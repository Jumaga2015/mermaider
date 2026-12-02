namespace Sugiyama.Internal;

/// <summary>
/// Edge routes for <see cref="CompoundLayoutMode.Flat"/>, as mermaid's dagre layout draws them: a polyline through the centre of
/// the edge's virtual node in every layer it crosses, from the border of the source to the border of the target. The renderer
/// draws it as a smooth curve, so two edges never share a run. The label sits at the middle of the polyline (dagre puts it on a
/// node in the middle layer). Edges with no layer to cross (same layer, self loops) keep the route they came with.
/// </summary>
internal static class LayerSplines
{
	internal static List<EdgeRouter.RoutedEdge> Run(GraphBuffer buf, LayoutGraph input, List<EdgeRouter.RoutedEdge> routes)
	{
		var next = new Dictionary<(int From, int Index), GraphEdge>();
		var starts = new Dictionary<int, GraphEdge>();
		foreach (var e in buf.Edges)
		{
			if (e.OriginalIndex >= input.Edges.Count)
				continue;
			if (e.From >= buf.RealNodeCount)
				next[(e.From, e.OriginalIndex)] = e;
			else
				_ = starts.TryAdd(e.OriginalIndex, e);
		}

		var result = new List<EdgeRouter.RoutedEdge>(routes.Count);
		foreach (var route in routes)
		{
			if (!starts.TryGetValue(route.OriginalIndex, out var first) || Chain(buf, first, next) is not { Count: >= 2 } chain || chain[0] == chain[^1]
				|| buf.Layers[chain[0]] == buf.Layers[chain[^1]])
			{
				result.Add(route);
				continue;
			}

			var points = chain.Select(n => Centre(buf, n)).ToList();
			points[0] = Border(buf, chain[0], points[1]);
			points[^1] = Border(buf, chain[^1], points[^2]);
			if (first.Reversed)
				points.Reverse();

			result.Add(new EdgeRouter.RoutedEdge(route.OriginalIndex, route.Reversed, points, input.Edges[route.OriginalIndex].LabelWidth > 0 ? Middle(points) : null));
		}

		return result;
	}

	/// <summary>Nodes from the real source through the virtual nodes to the real target, in buffer direction. Null when broken.</summary>
	private static List<int>? Chain(GraphBuffer buf, GraphEdge first, Dictionary<(int From, int Index), GraphEdge> next)
	{
		var chain = new List<int> { first.From, first.To };
		var cur = first.To;
		while (cur >= buf.RealNodeCount)
		{
			if (!next.TryGetValue((cur, first.OriginalIndex), out var e) || chain.Count > buf.NodeCount)
				return null;
			cur = e.To;
			chain.Add(cur);
		}

		return chain;
	}

	/// <summary>Centre of a real node's box, or the position of a virtual node (a point: it has no size).</summary>
	private static LayoutPoint Centre(GraphBuffer buf, int n) =>
		n < buf.RealNodeCount ? new(buf.X[n] + (buf.NodeWidths[n] / 2), buf.Y[n] + (buf.NodeHeights[n] / 2)) : new(buf.X[n], buf.Y[n]);

	/// <summary>Where the line from the centre of <paramref name="n"/> towards <paramref name="toward"/> leaves its box.</summary>
	private static LayoutPoint Border(GraphBuffer buf, int n, LayoutPoint toward)
	{
		var c = Centre(buf, n);
		var dx = toward.X - c.X;
		var dy = toward.Y - c.Y;
		var hw = buf.NodeWidths[n] / 2;
		var hh = buf.NodeHeights[n] / 2;
		if (Math.Abs(dx) < 1e-9 && Math.Abs(dy) < 1e-9)
			return c;
		var t = Math.Min(Math.Abs(dx) < 1e-9 ? double.MaxValue : hw / Math.Abs(dx), Math.Abs(dy) < 1e-9 ? double.MaxValue : hh / Math.Abs(dy));
		return new LayoutPoint(c.X + (dx * t), c.Y + (dy * t));
	}

	/// <summary>The middle of the polyline: its middle point, or the middle of its middle segment.</summary>
	private static LayoutPoint Middle(List<LayoutPoint> points)
	{
		if (points.Count % 2 == 1)
			return points[points.Count / 2];
		var a = points[(points.Count / 2) - 1];
		var b = points[points.Count / 2];
		return new LayoutPoint((a.X + b.X) / 2, (a.Y + b.Y) / 2);
	}
}
