import * as THREE from 'three';

const clamp01 = value => Math.max(0, Math.min(1, value));
const smooth = (edge0, edge1, value) => {
  const t = clamp01((value - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};

function addBone(parent, name, x, y, z, bones) {
  const bone = new THREE.Bone();
  bone.name = name;
  bone.position.set(x, y, z);
  parent.add(bone);
  bones.push(bone);
  return bone;
}

/** Adds a simple weighted humanoid skeleton to an unrigged, upright tactical GLTF. */
export function rigStaticOperator(root) {
  root.updateMatrixWorld(true);
  const rootInverse = root.matrixWorld.clone().invert();
  const sourceMeshes = [];
  const bounds = new THREE.Box3();

  root.traverse(object => {
    if (!object.isMesh || object.isSkinnedMesh || !object.geometry?.attributes?.position) return;
    const geometry = object.geometry.clone();
    const relative = rootInverse.clone().multiply(object.matrixWorld);
    geometry.applyMatrix4(relative);
    geometry.computeBoundingBox();
    bounds.union(geometry.boundingBox);
    sourceMeshes.push({ object, geometry });
  });

  const size = bounds.getSize(new THREE.Vector3());
  if (!sourceMeshes.length || size.y < 0.1) return null;
  const center = bounds.getCenter(new THREE.Vector3());
  const height = size.y;
  const halfWidth = Math.max(size.x * 0.5, 0.01);
  const bones = [];
  const rootBone = addBone(root, 'operator_root', center.x, bounds.min.y, center.z, bones);
  const hips = addBone(rootBone, 'operator_hips', 0, height * 0.48, 0, bones);
  const spine = addBone(hips, 'operator_spine', 0, height * 0.055, 0, bones);
  const chest = addBone(spine, 'operator_chest', 0, height * 0.13, 0, bones);
  const neck = addBone(chest, 'operator_neck', 0, height * 0.13, 0, bones);
  const head = addBone(neck, 'operator_head', 0, height * 0.08, 0, bones);
  const shoulderX = halfWidth * 0.34;
  const leftArm = addBone(chest, 'operator_left_arm', -shoulderX, height * 0.055, 0, bones);
  const leftForearm = addBone(leftArm, 'operator_left_forearm', 0, -height * 0.19, 0, bones);
  const rightArm = addBone(chest, 'operator_right_arm', shoulderX, height * 0.055, 0, bones);
  const rightForearm = addBone(rightArm, 'operator_right_forearm', 0, -height * 0.19, 0, bones);
  const hipX = halfWidth * 0.16;
  const leftThigh = addBone(hips, 'operator_left_thigh', -hipX, -height * 0.015, 0, bones);
  const leftShin = addBone(leftThigh, 'operator_left_shin', 0, -height * 0.205, 0, bones);
  const rightThigh = addBone(hips, 'operator_right_thigh', hipX, -height * 0.015, 0, bones);
  const rightShin = addBone(rightThigh, 'operator_right_shin', 0, -height * 0.205, 0, bones);
  const indices = new Map(bones.map((bone, index) => [bone.name, index]));
  const skeleton = new THREE.Skeleton(bones);

  for (const { object, geometry } of sourceMeshes) {
    const position = geometry.attributes.position;
    const skinIndices = new Uint16Array(position.count * 4);
    const skinWeights = new Float32Array(position.count * 4);
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), y = position.getY(i), ny = clamp01((y - bounds.min.y) / height);
      const nx = (x - center.x) / halfWidth;
      const sideLeft = nx < 0;
      const armInfluence = smooth(0.27, 0.62, Math.abs(nx)) * smooth(0.43, 0.54, ny) * (1 - smooth(0.77, 0.9, ny));
      const headInfluence = smooth(0.79, 0.91, ny);
      const legInfluence = 1 - smooth(0.37, 0.51, ny);
      let a, b, wa, wb;

      if (headInfluence > 0.56) {
        a = indices.get('operator_head'); b = indices.get('operator_neck'); wa = headInfluence; wb = 1 - wa;
      } else if (armInfluence > 0.44 && armInfluence > legInfluence) {
        const upper = sideLeft ? leftArm : rightArm;
        const lower = sideLeft ? leftForearm : rightForearm;
        const lowerWeight = 1 - smooth(0.51, 0.69, ny);
        a = indices.get(upper.name); b = indices.get(lower.name); wa = armInfluence * (1 - lowerWeight); wb = armInfluence * lowerWeight;
        const torsoWeight = 1 - armInfluence;
        if (torsoWeight > 0.02) {
          const total = wa + wb + torsoWeight;
          const slot = i * 4;
          skinIndices[slot] = a; skinWeights[slot] = wa / total;
          skinIndices[slot + 1] = b; skinWeights[slot + 1] = wb / total;
          skinIndices[slot + 2] = indices.get(ny < 0.65 ? 'operator_spine' : 'operator_chest'); skinWeights[slot + 2] = torsoWeight / total;
          continue;
        }
      } else if (legInfluence > 0.48) {
        const upper = sideLeft ? leftThigh : rightThigh;
        const lower = sideLeft ? leftShin : rightShin;
        const lowerWeight = 1 - smooth(0.18, 0.39, ny);
        a = indices.get(upper.name); b = indices.get(lower.name); wa = 1 - lowerWeight; wb = lowerWeight;
      } else {
        a = indices.get(ny < 0.63 ? 'operator_spine' : 'operator_chest');
        b = indices.get('operator_hips');
        wa = smooth(0.38, 0.55, ny); wb = 1 - wa;
      }

      const total = Math.max(wa + wb, 0.001), slot = i * 4;
      skinIndices[slot] = a; skinWeights[slot] = wa / total;
      skinIndices[slot + 1] = b; skinWeights[slot + 1] = wb / total;
    }
    geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
    geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));
    const skinned = new THREE.SkinnedMesh(geometry, object.material);
    skinned.name = object.name;
    skinned.castShadow = object.castShadow;
    skinned.receiveShadow = object.receiveShadow;
    skinned.frustumCulled = false;
    object.parent.remove(object);
    root.add(skinned);
    root.updateMatrixWorld(true);
    skinned.bind(skeleton);
  }

  root.userData.motionRig = {
    kind: 'bones', bones, root: rootBone, hips, spine, chest, neck, head,
    leftArm, leftForearm, rightArm, rightForearm,
    leftThigh, leftShin, rightThigh, rightShin, phase: Math.random() * Math.PI * 2,
  };
  return root.userData.motionRig;
}
