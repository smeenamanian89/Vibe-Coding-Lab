import React, { useRef, useEffect, useState } from 'react';
import * as d3 from 'd3';
import { GravityAnalysisResult, NodeData, LinkData, GraphData } from '../types';

interface GravityMapProps {
  result: GravityAnalysisResult;
  hypothesis: string;
}

const GravityMap: React.FC<GravityMapProps> = ({ result, hypothesis }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState<number>(0);
  const [height, setHeight] = useState<number>(0);

  // Function to create or update the graph data
  const createGraphData = (
    result: GravityAnalysisResult,
    hypothesisText: string,
  ): GraphData => {
    const nodes: NodeData[] = [];
    const links: LinkData[] = [];

    // Hypothesis node
    const hypothesisNodeId = 'hypothesis_0';
    nodes.push({ id: hypothesisNodeId, name: hypothesisText, type: 'hypothesis' });

    // Gravity Score node (conceptual, connected to hypothesis for visual centrality)
    const gravityScoreNodeId = 'gravity_score_0';
    nodes.push({
      id: gravityScoreNodeId,
      name: `Gravity: ${result.gravityScore}`,
      type: 'hypothesis', // Visual type, but represents score
      value: result.gravityScore, // Used for size
    });
    links.push({ source: hypothesisNodeId, target: gravityScoreNodeId, type: 'supports' });


    // Evidence breakdown nodes
    result.evidenceBreakdown.forEach((item, index) => {
      const nodeId = `evidence_${index}`;
      nodes.push({
        id: nodeId,
        name: item.content,
        type: item.type,
        weight: item.weight,
      });
      links.push({
        source: hypothesisNodeId,
        target: nodeId,
        type: item.type === 'supporting' ? 'supports' : 'contradicts',
      });
    });

    // Drift map nodes (these are separate from evidenceBreakdown if they are *only* contradictions not initially provided as evidence)
    // Assuming driftMap points might be separate concepts or summaries derived by AI.
    result.driftMap.forEach((point, index) => {
      // Avoid duplicate nodes if a drift point is also in evidenceBreakdown
      const existsInBreakdown = result.evidenceBreakdown.some(eb => eb.content === point.point);
      if (!existsInBreakdown) {
        const nodeId = `drift_${index}`;
        // Assign a conceptual weight based on severity for visual consistency
        const weight = point.severity === 'high' ? 8 : (point.severity === 'medium' ? 5 : 2);
        nodes.push({ id: nodeId, name: point.point, type: 'contradictory', weight: weight });
        links.push({ source: hypothesisNodeId, target: nodeId, type: 'contradicts' });
      }
    });

    // Next Experiment node
    const experimentNodeId = 'experiment_0';
    nodes.push({
      id: experimentNodeId,
      name: `Next: ${result.nextExperiment}`,
      type: 'next_experiment',
      weight: 7, // Fixed weight for visibility
    });
    links.push({ source: hypothesisNodeId, target: experimentNodeId, type: 'leads_to' });

    return { nodes, links };
  };

  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        setWidth(containerRef.current.offsetWidth);
        setHeight(containerRef.current.offsetHeight);
      }
    };

    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  useEffect(() => {
    if (width === 0 || height === 0) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove(); // Clear SVG contents for re-render

    const graphData = createGraphData(result, hypothesis);

    const simulation = d3
      .forceSimulation<NodeData, LinkData>(graphData.nodes)
      .force('link', d3.forceLink<NodeData, LinkData>(graphData.links).id((d: any) => d.id).distance(100))
      .force('charge', d3.forceManyBody().strength(-300))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collide', d3.forceCollide<NodeData>().radius((d) => (d.type === 'hypothesis' ? 30 : (d.value ? d.value / 2 : (d.weight ? d.weight * 2 + 10 : 20))) + 5)); // Add collision force

    // Define color scales for nodes
    const colorScale = d3.scaleOrdinal<string, string>()
      .domain(['hypothesis', 'supporting', 'contradictory', 'next_experiment'])
      .range(['#1e40af', '#10b981', '#ef4444', '#f59e0b']); // blue, green, red, amber

    // Define radius scale for nodes based on weight/value
    const radiusScale = d3.scaleLinear<number, number>()
      .domain([0, 100]) // Max gravity score
      .range([15, 40]); // Min and max radius for gravity score

    const evidenceRadiusScale = d3.scaleLinear<number, number>()
      .domain([0, 10]) // Max evidence weight
      .range([10, 25]); // Min and max radius for evidence nodes

    // Add links
    const link = svg
      .append('g')
      .attr('class', 'links')
      .selectAll('line')
      .data(graphData.links)
      .enter()
      .append('line')
      .attr('stroke-width', (d) => (d.type === 'supports' ? 2 : (d.type === 'contradicts' ? 3 : 1)))
      .attr('stroke', (d) => (d.type === 'supports' ? '#4ade80' : (d.type === 'contradicts' ? '#ef4444' : '#fcd34d')))
      .attr('stroke-dasharray', (d) => (d.type === 'contradicts' ? '5,5' : '0,0'));

    // Add nodes
    const node = svg
      .append('g')
      .attr('class', 'nodes')
      .selectAll('g')
      .data(graphData.nodes)
      .enter()
      .append('g')
      .call(
        d3
          .drag<SVGCircleElement, NodeData>()
          .on('start', dragstarted)
          .on('drag', dragged)
          .on('end', dragended) as any // Cast to any to bypass d3 type mismatch
      );

    node
      .append('circle')
      .attr('r', (d) => {
        if (d.type === 'hypothesis' && d.value !== undefined) {
          // Special sizing for the gravity score bubble
          return radiusScale(d.value);
        } else if (d.weight !== undefined) {
          // Sizing for weighted evidence nodes
          return evidenceRadiusScale(d.weight);
        }
        return d.type === 'hypothesis' ? 25 : 15; // Default for other nodes
      })
      .attr('fill', (d) => colorScale(d.type))
      .attr('stroke', '#fff')
      .attr('stroke-width', 1.5)
      .attr('class', (d) => `node-circle ${d.type}`);

    node
      .append('text')
      .attr('text-anchor', 'middle')
      .attr('alignment-baseline', 'middle')
      .attr('font-size', (d) => {
        if (d.type === 'hypothesis' && d.value !== undefined) return `${radiusScale(d.value) * 0.7}px`;
        if (d.weight !== undefined) return `${evidenceRadiusScale(d.weight) * 0.7}px`;
        return '10px';
      })
      .attr('fill', (d) => (d.type === 'hypothesis' && d.value !== undefined ? '#fff' : '#333')) // White for gravity score, dark for others
      .attr('pointer-events', 'none') // Prevents text from blocking drag events
      .text((d) => {
        if (d.type === 'hypothesis' && d.id === 'hypothesis_0') {
          return 'Hypothesis';
        }
        if (d.type === 'hypothesis' && d.value !== undefined) {
          return `${d.value}`; // Show gravity score as number
        }
        const words = d.name.split(' ');
        const firstFewWords = words.slice(0, 3).join(' ');
        return words.length > 3 ? `${firstFewWords}...` : firstFewWords; // Truncate long text
      });

    node.append('title').text((d) => d.name); // Full text on hover

    simulation.on('tick', () => {
      link
        .attr('x1', (d: any) => (d.source as NodeData).x)
        .attr('y1', (d: any) => (d.source as NodeData).y)
        .attr('x2', (d: any) => (d.target as NodeData).x)
        .attr('y2', (d: any) => (d.target as NodeData).y);

      node.attr('transform', (d: any) => `translate(${d.x},${d.y})`);
    });

    // FIX: Explicitly type 'event' and cast 'd' to 'd3.SimulationNodeDatum' to access properties like 'fx', 'fy', 'x', 'y'.
    function dragstarted(event: d3.D3DragEvent<SVGCircleElement, NodeData, NodeData>, d: NodeData) {
      if (!event.active) simulation.alphaTarget(0.3).restart();
      const nodeDatum = d as d3.SimulationNodeDatum;
      nodeDatum.fx = nodeDatum.x;
      nodeDatum.fy = nodeDatum.y;
    }

    // FIX: Explicitly type 'event' and cast 'd' to 'd3.SimulationNodeDatum' to access properties like 'fx', 'fy', 'x', 'y'.
    function dragged(event: d3.D3DragEvent<SVGCircleElement, NodeData, NodeData>, d: NodeData) {
      const nodeDatum = d as d3.SimulationNodeDatum;
      nodeDatum.fx = event.x;
      nodeDatum.fy = event.y;
    }

    // FIX: Explicitly type 'event' and cast 'd' to 'd3.SimulationNodeDatum' to access properties like 'fx', 'fy', 'x', 'y'.
    function dragended(event: d3.D3DragEvent<SVGCircleElement, NodeData, NodeData>, d: NodeData) {
      if (!event.active) simulation.alphaTarget(0);
      const nodeDatum = d as d3.SimulationNodeDatum;
      nodeDatum.fx = null;
      nodeDatum.fy = null;
    }

    return () => {
      simulation.stop();
    };
  }, [result, hypothesis, width, height]);

  return (
    <div ref={containerRef} className="w-full h-full min-h-[400px]">
      {width > 0 && height > 0 && (
        <svg ref={svgRef} width={width} height={height}></svg>
      )}
      {!(width > 0 && height > 0) && (
        <div className="flex items-center justify-center h-full text-gray-500">
          Adjusting map size...
        </div>
      )}
    </div>
  );
};

export default GravityMap;