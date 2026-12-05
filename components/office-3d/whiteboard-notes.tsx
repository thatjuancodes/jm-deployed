import { useCallback } from "react";
import { talkSlides } from "../office-talk";
import { useTexture } from "./geometry";
import { whiteboardPosition } from "./room";
import { createCanvasTexture } from "./textures";

export function WhiteboardNotes({ step }: { step: number }) {
  const paint = useCallback(() => {
    const { context, texture } = createCanvasTexture(720, 324);
    context.fillStyle = "#225345";
    context.font = "700 30px sans-serif";
    context.fillText(`AI AT WORK   /   0${step + 1}`, 38, 63);
    context.strokeStyle = "#517a68";
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(38, 83);
    context.quadraticCurveTo(170, 88, 350, 80);
    context.stroke();
    context.fillStyle = "#252e36";
    context.font = "600 43px sans-serif";
    talkSlides[step].board.forEach((line, index) => {
      const y = 166 + index * 75;
      context.fillText(line, 72, y, 600);
      context.beginPath();
      context.arc(44, y - 11, 6, 0, Math.PI * 2);
      context.fill();
    });
    return texture;
  }, [step]);
  const texture = useTexture(paint);

  return (
    <mesh position={[whiteboardPosition[0] + 0.035, whiteboardPosition[1], whiteboardPosition[2]]} rotation={[0, Math.PI / 2, 0]}>
      <planeGeometry args={[3.24, 1.458]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}
