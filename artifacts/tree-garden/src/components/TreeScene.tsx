import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

interface TreeSceneProps {
  waterCount: number;
}

function isWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

export function TreeScene({ waterCount }: TreeSceneProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const treeGroupRef = useRef<THREE.Group | null>(null);
  const dropletsRef = useRef<{ mesh: THREE.Mesh; vy: number; active: boolean }[]>([]);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const targetScaleRef = useRef(1);
  const prevWaterCountRef = useRef(waterCount);
  const frameIdRef = useRef<number>(0);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  useEffect(() => {
    if (!mountRef.current) return;

    if (!isWebGLAvailable()) {
      setWebglUnavailable(true);
      return;
    }

    // 1. Scene Setup
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setWebglUnavailable(true);
      return;
    }
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // Enable Shadows
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    mountRef.current.appendChild(renderer.domElement);

    const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 6, 18);
    camera.lookAt(0, 4, 0);

    // 2. Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xfffae6, 1.2);
    dirLight.position.set(8, 15, 8);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 50;
    dirLight.shadow.camera.left = -10;
    dirLight.shadow.camera.right = 10;
    dirLight.shadow.camera.top = 10;
    dirLight.shadow.camera.bottom = -10;
    dirLight.shadow.bias = -0.0005;
    scene.add(dirLight);

    const backLight = new THREE.DirectionalLight(0xcce6ff, 0.5);
    backLight.position.set(-8, 6, -8);
    scene.add(backLight);

    // 3. Tree Construction
    const treeGroup = new THREE.Group();
    treeGroupRef.current = treeGroup;

    const trunkMaterial = new THREE.MeshStandardMaterial({ 
      color: 0x6e4e37, 
      roughness: 0.9,
      flatShading: true
    });
    const leafMaterial = new THREE.MeshStandardMaterial({ 
      color: 0x558b2f, 
      roughness: 0.85,
      flatShading: true
    });

    const trunkHeight = 3.5;
    const trunkGeom = new THREE.CylinderGeometry(0.25, 0.45, trunkHeight, 8);
    const trunk = new THREE.Mesh(trunkGeom, trunkMaterial);
    trunk.position.y = trunkHeight / 2;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    treeGroup.add(trunk);

    const addBranch = (yPos: number, angle: number, rotationY: number, length: number) => {
      const branchGroup = new THREE.Group();
      branchGroup.position.set(0, yPos, 0);
      branchGroup.rotation.y = rotationY;
      branchGroup.rotation.z = angle;

      const branchGeom = new THREE.CylinderGeometry(0.12, 0.22, length, 6);
      const branch = new THREE.Mesh(branchGeom, trunkMaterial);
      branch.position.y = length / 2;
      branch.castShadow = true;
      branch.receiveShadow = true;
      branchGroup.add(branch);

      const leafGeom = new THREE.SphereGeometry(1.2 + Math.random() * 0.4, 9, 9);
      const leaf = new THREE.Mesh(leafGeom, leafMaterial);
      leaf.position.y = length;
      leaf.scale.set(1, 0.85, 1);
      leaf.rotation.set(Math.random(), Math.random(), Math.random());
      leaf.castShadow = true;
      leaf.receiveShadow = true;
      branchGroup.add(leaf);

      treeGroup.add(branchGroup);
    };

    addBranch(1.8, Math.PI / 4, 0, 2.2);
    addBranch(2.4, Math.PI / 3.5, Math.PI * (2/3), 2.0);
    addBranch(2.0, Math.PI / 3, Math.PI * (4/3), 2.4);

    const topLeafGeom = new THREE.SphereGeometry(1.8, 10, 10);
    const topLeaf = new THREE.Mesh(topLeafGeom, leafMaterial);
    topLeaf.position.y = trunkHeight + 0.3;
    topLeaf.scale.set(1, 0.85, 1);
    topLeaf.castShadow = true;
    topLeaf.receiveShadow = true;
    treeGroup.add(topLeaf);

    scene.add(treeGroup);

    // Ground Patch
    const groundGeom = new THREE.CylinderGeometry(3.5, 3.5, 0.15, 32);
    const groundMat = new THREE.MeshStandardMaterial({ 
      color: 0x79553d, 
      roughness: 1,
      flatShading: true
    });
    const ground = new THREE.Mesh(groundGeom, groundMat);
    ground.position.y = 0.075;
    ground.receiveShadow = true;
    scene.add(ground);

    // 4. Animation Loop
    let currentScale = 1;
    let treeRotation = 0;

    const animate = () => {
      frameIdRef.current = requestAnimationFrame(animate);

      // Smooth scale interpolation
      currentScale += (targetScaleRef.current - currentScale) * 0.06;
      if (treeGroupRef.current) {
        treeGroupRef.current.scale.set(currentScale, currentScale, currentScale);
        
        // Gentle idle rotation
        treeRotation += 0.0015;
        treeGroupRef.current.rotation.y = Math.sin(treeRotation) * 0.15;
      }

      // Update Droplets
      if (dropletsRef.current.length > 0 && sceneRef.current) {
        dropletsRef.current.forEach(drop => {
          if (drop.active) {
            drop.vy -= 0.006; // gravity
            drop.mesh.position.y += drop.vy;
            drop.mesh.scale.multiplyScalar(0.97); // slightly shrink as they fall

            // Collision with soil
            if (drop.mesh.position.y < 0.2) {
              drop.active = false;
              sceneRef.current?.remove(drop.mesh);
            }
          }
        });
        dropletsRef.current = dropletsRef.current.filter(d => d.active);
      }

      renderer.render(scene, camera);
    };

    animate();

    // 5. Interactivity & Resize
    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    // Pointer events for rotating the tree manually
    let isDragging = false;
    let previousX = 0;

    const canvas = renderer.domElement;
    
    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      previousX = e.clientX;
      canvas.style.cursor = 'grabbing';
    };
    const onPointerMove = (e: PointerEvent) => {
      if (isDragging && treeGroupRef.current) {
        const deltaX = e.clientX - previousX;
        treeGroupRef.current.rotation.y += deltaX * 0.008;
        previousX = e.clientX;
      }
    };
    const onPointerUp = () => { 
      isDragging = false; 
      canvas.style.cursor = 'grab';
    };
    const onPointerLeave = () => { 
      isDragging = false; 
      canvas.style.cursor = 'grab';
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointerleave', onPointerLeave);
    canvas.style.cursor = 'grab';

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(frameIdRef.current);
      
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointerleave', onPointerLeave);

      if (mountRef.current) {
        mountRef.current.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  // Handle Water Action
  useEffect(() => {
    if (waterCount > prevWaterCountRef.current) {
      // Calculate new target scale (max 3x)
      targetScaleRef.current = Math.min(1 + waterCount * 0.08, 3.0);
      
      if (sceneRef.current) {
        const dropGeom = new THREE.SphereGeometry(0.12, 8, 8);
        const dropMat = new THREE.MeshStandardMaterial({ 
          color: 0x4fc3f7, 
          transparent: true, 
          opacity: 0.8,
          roughness: 0.1,
          metalness: 0.2
        });

        // Spawn 15 droplets
        for (let i = 0; i < 15; i++) {
          const drop = new THREE.Mesh(dropGeom, dropMat);
          const currentScale = targetScaleRef.current;
          const spread = 2.5 * currentScale;
          
          drop.position.set(
            (Math.random() - 0.5) * spread,
            (5 + Math.random() * 2) * currentScale, // Start above the tree
            (Math.random() - 0.5) * spread
          );
          drop.castShadow = true;
          
          sceneRef.current.add(drop);
          dropletsRef.current.push({
            mesh: drop,
            vy: -0.05 - Math.random() * 0.08,
            active: true
          });
        }
      }
      prevWaterCountRef.current = waterCount;
    }
  }, [waterCount]);

  if (webglUnavailable) {
    return (
      <div className="absolute inset-0 z-0 flex items-center justify-center">
        <p className="text-teal-900/60 text-sm font-korean">
          이 브라우저에서는 3D 나무를 표시할 수 없습니다.
        </p>
      </div>
    );
  }

  return (
    <div 
      ref={mountRef} 
      className="absolute inset-0 z-0" 
      style={{ touchAction: 'none' }}
    />
  );
}
