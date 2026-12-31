import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Float } from '@react-three/drei';

function FloatingObject() {
  const objectRef = useRef();

  useFrame((state, delta) => {
    if (objectRef.current) {
      objectRef.current.rotation.y += delta * 0.6;
      objectRef.current.rotation.x += delta * 0.2;
    }
  });

  return (
    <Float speed={2} rotationIntensity={0.5} floatIntensity={1}>
      <mesh ref={objectRef}>
        <icosahedronGeometry args={[1.4, 1]} />
        <meshStandardMaterial
          color="#6C63FF"
          metalness={0.7}
          roughness={0.2}
          wireframe={false}
        />
      </mesh>
    </Float>
  );
}

export default function SmartFind3D() {
  return (
    <div style={{ width: '100%', height: '400px' }}>
      <Canvas camera={{ position: [0, 0, 5], fov: 45 }}>
        <ambientLight intensity={1.5} />
        <directionalLight position={[3, 4, 5]} intensity={2} />
        <pointLight position={[-3, -2, 2]} color="#00D9FF" intensity={2} />

        <FloatingObject />

        <OrbitControls
          enableZoom={false}
          autoRotate
          autoRotateSpeed={1}
        />
      </Canvas>
    </div>
  );
}