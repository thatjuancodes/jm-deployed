import { createCanvasTexture } from "./textures";

const agents = [
  { name: "Research", task: "Summarize requirements", color: "#8ebfe2" },
  { name: "Build", task: "Build the prototype", color: "#a7dfc9" },
  { name: "Review", task: "Check acceptance criteria", color: "#e8c28a" },
];

const handoffs = [
  { title: "Brief assigned", route: "Orchestrator → Research" },
  { title: "Spec handed off", route: "Research → Build" },
  { title: "Review requested", route: "Build → Review" },
  { title: "Ready for human review", route: "Review → Human reviewer" },
];

export const approvalStage = agents.length;
export const stillStage = 1;

const screenHeaders = {
  roster: { title: "Agent roster", accent: "#8ebfe2", background: "#18334b" },
  orchestration: { title: "Agent orchestration", accent: "#a7dfc9", background: "#163a3c" },
  handoffs: { title: "Handoff log", accent: "#e8c28a", background: "#333446" },
};

function screenText(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  color = "#f1f5f9",
  weight = 600,
) {
  context.font = `${weight} ${size}px system-ui, sans-serif`;
  context.fillStyle = color;
  context.fillText(text, x, y);
}

function screenCard(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  accent?: string,
) {
  context.beginPath();
  context.roundRect(x, y, width, height, 10);
  context.fillStyle = accent ? "#263e4d" : "#182a3b";
  context.fill();
  context.strokeStyle = accent ?? "#355265";
  context.lineWidth = accent ? 3 : 2;
  context.stroke();
}

function screenDot(context: CanvasRenderingContext2D, x: number, y: number, color: string) {
  context.beginPath();
  context.arc(x, y, 6, 0, Math.PI * 2);
  context.fillStyle = color;
  context.fill();
}

function agentStatus(index: number, stage: number) {
  if (index < stage) return "Done";
  return index === stage ? "Running" : "Queued";
}

function paintActiveRoute(context: CanvasRenderingContext2D, stage: number, pulse: number | null) {
  const y = 118 + stage * 78;
  const route = new Path2D();
  route.moveTo(251, 196);
  route.lineTo(315, 196);
  route.lineTo(315, y);
  route.lineTo(361, y);
  context.strokeStyle = agents[stage].color;
  context.lineWidth = 4;
  context.stroke(route);

  if (pulse === null) return;
  const routeLength = 110 + Math.abs(y - 196);
  const trail = 26;
  context.save();
  context.lineWidth = 8;
  context.lineCap = "round";
  context.strokeStyle = "#f0fff8";
  context.shadowColor = agents[stage].color;
  context.shadowBlur = 12;
  context.setLineDash([trail, routeLength + trail]);
  context.lineDashOffset = trail - (routeLength + trail) * pulse;
  context.stroke(route);
  context.restore();
}

function paintOrchestration(context: CanvasRenderingContext2D, stage: number, pulse: number | null) {
  context.strokeStyle = "#668e91";
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(251, 196);
  context.lineTo(315, 196);
  context.moveTo(315, 118);
  context.lineTo(315, 274);
  for (const y of [118, 196, 274]) {
    context.moveTo(315, y);
    context.lineTo(361, y);
  }
  context.stroke();
  if (stage < approvalStage) paintActiveRoute(context, stage, pulse);
  screenDot(context, 315, 196, "#a7dfc9");

  screenCard(context, 28, 149, 223, 94);
  context.fillStyle = "#a7dfc9";
  context.fillRect(29, 171, 4, 50);
  screenText(context, "Orchestrator", 49, 194, 28);
  screenText(context, "Routes work", 50, 222, 22, "#bacbd8", 500);

  agents.forEach(({ name, color }, index) => {
    const y = 85 + index * 78;
    screenCard(context, 361, y, 251, 66, index === stage ? color : undefined);
    screenDot(context, 384, y + 33, color);
    screenText(context, name, 399, y + 41, 25);
    context.textAlign = "right";
    screenText(context, agentStatus(index, stage), 599, y + 40, 18, color);
    context.textAlign = "left";
  });

  const waitingForApproval = stage === approvalStage;
  screenText(
    context,
    waitingForApproval ? "Waiting for human approval" : "Human approval required",
    29, 334, 19, waitingForApproval ? "#e8c28a" : "#a7dfc9",
  );
}

export function createAgentScreen(view: keyof typeof screenHeaders) {
  const width = 640;
  const height = 352;
  const { title, accent, background: startColor } = screenHeaders[view];
  const { context, texture } = createCanvasTexture(width, height);
  const background = context.createLinearGradient(0, 0, width, height);
  background.addColorStop(0, startColor);
  background.addColorStop(1, "#101927");

  function draw(stage: number, pulse: number | null = null) {
    context.fillStyle = background;
    context.fillRect(0, 0, width, height);
    context.fillStyle = "#667f9155";
    context.fillRect(0, 67, width, 2);
    context.fillStyle = accent;
    context.fillRect(28, 25, 5, 23);
    screenText(context, title, 46, 47, 34);
    texture.needsUpdate = true;

    if (view === "orchestration") {
      screenText(context, "DEMO RUN", 514, 43, 18, accent, 700);
      paintOrchestration(context, stage, pulse);
      return;
    }

    if (view === "roster") {
      agents.forEach(({ name, task, color }, index) => {
        const y = 87 + index * 83;
        screenCard(context, 28, y, 584, 72, index === stage ? color : undefined);
        screenDot(context, 53, y + 24, color);
        screenText(context, name, 72, y + 32, 29);
        screenText(context, task, 72, y + 57, 21, "#bacbd8", 500);
        context.textAlign = "right";
        screenText(context, agentStatus(index, stage), 585, y + 43, 24, color);
        context.textAlign = "left";
      });
      return;
    }

    context.fillStyle = "#668096";
    context.fillRect(47, 105, 2, stage * 63);
    handoffs.slice(0, stage + 1).forEach(({ title, route }, index) => {
      const y = 105 + index * 63;
      const color = agents[index]?.color ?? "#e8c28a";
      screenDot(context, 48, y, color);
      screenText(context, title, 72, y + 9, 26, index === stage ? color : "#e0e9f2");
      screenText(context, route, 72, y + 34, 20, "#bacbd8", 500);
    });
  }

  draw(stillStage);
  return { texture, draw };
}
