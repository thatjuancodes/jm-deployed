import { useEffect, useMemo } from "react";
import { BufferAttribute, type BufferGeometry, type CanvasTexture, type Group, Mesh, MeshBasicMaterial } from "three";
import { useTexture } from "./geometry";
import { createCanvasTexture } from "./textures";

function paintLaptopScreen(title: string, accent: string) {
  const { context, texture } = createCanvasTexture(384, 240);
  context.fillStyle = "#182536";
  context.fillRect(0, 0, 384, 240);
  context.fillStyle = "#203449";
  context.fillRect(0, 0, 384, 46);
  context.fillStyle = accent;
  context.fillRect(18, 14, 4, 17);
  context.fillStyle = "#e7f2f7";
  context.font = "600 21px system-ui, sans-serif";
  context.fillText(title, 32, 30);

  for (let row = 0; row < 4; row++) {
    const y = 62 + row * 41;
    context.fillStyle = "#263a4d";
    context.fillRect(18, y, 348, 32);
    context.fillStyle = accent;
    context.fillRect(28, y + 10, 7, 7);
    context.fillStyle = "#8196ab";
    context.fillRect(46, y + 11, 176 - row * 17, 4);
    context.fillStyle = "#556d83";
    context.fillRect(46, y + 21, 107 + row * 18, 3);
  }
  return texture;
}

const screenPainters = {
  notes: () => paintLaptopScreen("Working notes", "#aadbc8"),
  review: () => paintLaptopScreen("Build review", "#9ec9e6"),
};

function lightLaptopScreen(source: Group, texture: CanvasTexture) {
  const laptop = source.clone();
  const material = new MeshBasicMaterial({ map: texture, toneMapped: false });
  const screenMeshes: BufferGeometry[] = [];

  laptop.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    if (object.material.name !== "Screen") {
      object.castShadow = true;
      object.receiveShadow = true;
      return;
    }

    const geometry = object.geometry.clone();
    geometry.computeBoundingBox();
    const bounds = geometry.boundingBox;
    if (!bounds) return;
    const position = geometry.getAttribute("position");
    const uv = new Float32Array(position.count * 2);

    for (let index = 0; index < position.count; index++) {
      uv[index * 2] = (bounds.max.z - position.getZ(index)) / (bounds.max.z - bounds.min.z);
      uv[index * 2 + 1] = (position.getY(index) - bounds.min.y) / (bounds.max.y - bounds.min.y);
    }
    geometry.setAttribute("uv", new BufferAttribute(uv, 2));
    object.geometry = geometry;
    object.material = material;
    screenMeshes.push(geometry);
  });

  return { laptop, material, screenMeshes };
}

export function MeetingLaptop({ source, screen }: { source: Group; screen: keyof typeof screenPainters }) {
  const texture = useTexture(screenPainters[screen]);
  const { laptop, material, screenMeshes } = useMemo(() => lightLaptopScreen(source, texture), [source, texture]);

  useEffect(() => () => {
    material.dispose();
    screenMeshes.forEach((geometry) => geometry.dispose());
  }, [material, screenMeshes]);

  return (
    <group position={[0, 1.381, 0.78]} rotation={[0, Math.PI / 2, 0]} scale={0.56}>
      <primitive object={laptop} name="Laptop by J-Toastie" position={[0.118, -0.004, 0.026]} />
    </group>
  );
}
