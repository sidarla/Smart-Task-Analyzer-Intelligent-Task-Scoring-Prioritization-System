import { Task, ScoredTask, PriorityStrategy, AnalysisResult } from '../types';

/**
 * Detects circular dependencies in the task graph using DFS.
 */
const detectCycles = (tasks: Task[]): string[][] => {
  const adj = new Map<string, string[]>();
  tasks.forEach(t => adj.set(t.id, t.dependencies));

  const cycles: string[][] = [];
  const visited = new Set<string>();
  const recursionStack = new Set<string>();
  const path: string[] = [];

  const dfs = (nodeId: string) => {
    visited.add(nodeId);
    recursionStack.add(nodeId);
    path.push(nodeId);

    const neighbors = adj.get(nodeId) || [];
    for (const neighbor of neighbors) {
      if (!visited.has(neighbor)) {
        if (tasks.find(t => t.id === neighbor)) { // Only traverse if dependency exists in current set
             dfs(neighbor);
        }
      } else if (recursionStack.has(neighbor)) {
        // Cycle detected
        const cycleStartIndex = path.indexOf(neighbor);
        cycles.push([...path.slice(cycleStartIndex)]);
      }
    }

    recursionStack.delete(nodeId);
    path.pop();
  };

  tasks.forEach(t => {
    if (!visited.has(t.id)) {
      dfs(t.id);
    }
  });

  return cycles;
};

/**
 * Checks if a blocked task effectively blocks its parent.
 * Returns a boost score based on how many important tasks depend on this one.
 */
const calculateDownstreamImpact = (taskId: string, allTasks: Task[], depth = 0): number => {
  if (depth > 5) return 0; // Prevent infinite recursion in case of missed cycles
  
  // Find tasks that depend on the current taskId
  const dependents = allTasks.filter(t => t.dependencies.includes(taskId));
  
  let impactScore = 0;
  dependents.forEach(dep => {
     // If a high importance task depends on this, this task gets a boost
     impactScore += (dep.importance * 2) + calculateDownstreamImpact(dep.id, allTasks, depth + 1);
  });
  
  return impactScore;
};

export const analyzeTasks = (tasks: Task[], strategy: PriorityStrategy): AnalysisResult => {
  const cycles = detectCycles(tasks);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const scoredTasks: ScoredTask[] = tasks.map(task => {
    const dueDate = new Date(task.due_date);
    const diffTime = dueDate.getTime() - today.getTime();
    const daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    // Check if blocked by an incomplete task that exists in the list
    // (In a real app, we'd check 'completed' status, here we assume all in list are pending)
    const isBlocked = task.dependencies.some(depId => tasks.find(t => t.id === depId));

    let score = 0;
    let explanationParts: string[] = [];

    // --- STRATEGY WEIGHTS ---
    let w_urgency = 1;
    let w_importance = 1;
    let w_effort = 1;

    switch (strategy) {
      case PriorityStrategy.FASTEST_WINS:
        w_effort = 4; // Heavily favor low effort
        w_urgency = 0.5;
        break;
      case PriorityStrategy.HIGH_IMPACT:
        w_importance = 4; // Heavily favor importance
        break;
      case PriorityStrategy.DEADLINE_DRIVEN:
        w_urgency = 4; // Heavily favor dates
        break;
      case PriorityStrategy.SMART_BALANCE:
      default:
        w_urgency = 2.5;
        w_importance = 2;
        w_effort = 1.5;
        break;
    }

    // 1. URGENCY SCORE
    let urgencyScore = 0;
    if (daysRemaining < 0) {
      urgencyScore = 100 + (Math.abs(daysRemaining) * 5); // Overdue penalty
      explanationParts.push("Overdue");
    } else if (daysRemaining === 0) {
      urgencyScore = 90;
      explanationParts.push("Due today");
    } else if (daysRemaining <= 2) {
      urgencyScore = 70;
      explanationParts.push("Due soon");
    } else {
      urgencyScore = Math.max(0, 60 - (daysRemaining * 2));
    }
    score += urgencyScore * w_urgency;

    // 2. IMPORTANCE SCORE
    // Normalized to 0-100 scale roughly (10 * 10)
    const importanceScore = task.importance * 10;
    score += importanceScore * w_importance;
    if (task.importance >= 8) explanationParts.push("High Value");

    // 3. EFFORT SCORE (Inverse)
    // Lower hours = Higher score. Cap at 100 for < 1 hour. 
    // Example: 1hr -> 20pts. 10hr -> 2pts.
    // Use a decay function: 100 / (hours + 1)
    const effortScore = 100 / (Math.max(0.5, task.estimated_hours) + 1);
    score += effortScore * w_effort;
    if (task.estimated_hours < 2 && strategy === PriorityStrategy.FASTEST_WINS) explanationParts.push("Quick Win");

    // 4. DEPENDENCY SCORE (Blocking Power)
    // If this task blocks other important tasks, raise priority
    const downstreamImpact = calculateDownstreamImpact(task.id, tasks);
    if (downstreamImpact > 0) {
        score += downstreamImpact * 1.5; // Weight blocking power
        explanationParts.push(`Unlocks ${downstreamImpact > 20 ? 'critical' : ''} tasks`);
    }

    // 5. BLOCKED PENALTY
    // If this task depends on others, it shouldn't be top priority unless we want to see it to resolve blocks.
    // However, usually, you can't work on it. Let's dampen the score heavily.
    if (isBlocked) {
        score = score * 0.1; // 90% penalty
        explanationParts.push("Blocked by dependencies");
    }

    // Determine Label
    let urgencyLabel: ScoredTask['urgencyLabel'] = 'Low';
    if (score > 300) urgencyLabel = 'Critical';
    else if (score > 150) urgencyLabel = 'High';
    else if (score > 80) urgencyLabel = 'Medium';

    return {
      ...task,
      score: Math.round(score),
      daysRemaining,
      explanation: explanationParts.join(" • "),
      urgencyLabel,
      isBlocked
    };
  });

  // Sort descending by score
  scoredTasks.sort((a, b) => b.score - a.score);

  return {
    sortedTasks: scoredTasks,
    circularDependencies: cycles
  };
};