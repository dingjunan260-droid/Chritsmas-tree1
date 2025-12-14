import { Vector3, MathUtils } from 'three';

export const generateConePoints = (count: number, radius: number, height: number): Float32Array => {
  const points = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    // Randomized placement within a cone volume
    const y = Math.random() * height; // Height from 0 to height
    const r = (radius * (height - y)) / height; // Radius at this height
    const theta = Math.random() * Math.PI * 2;
    const distance = Math.sqrt(Math.random()) * r; // Uniform distribution on disc

    const x = distance * Math.cos(theta);
    const z = distance * Math.sin(theta);

    points[i * 3] = x;
    points[i * 3 + 1] = y - height / 2; // Center vertically
    points[i * 3 + 2] = z;
  }
  return points;
};

export const generateNebulaPoints = (count: number, innerRadius: number, outerRadius: number): Float32Array => {
  const points = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const theta = Math.random() * Math.PI * 2;
    const r = innerRadius + Math.random() * (outerRadius - innerRadius);
    
    // Spread vertically for volume
    const y = (Math.random() - 0.5) * 4; 

    const x = r * Math.cos(theta);
    const z = r * Math.sin(theta);

    points[i * 3] = x;
    points[i * 3 + 1] = y;
    points[i * 3 + 2] = z;
  }
  return points;
};
