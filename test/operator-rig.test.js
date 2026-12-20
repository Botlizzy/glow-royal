import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { rigStaticOperator } from '../src/operator-rig.js';

test('static operator geometry becomes a weighted, animated humanoid mesh', () => {
  const root = new THREE.Group();
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2, 0.5, 6, 10, 4), new THREE.MeshStandardMaterial());
  mesh.name = 'operator-source-test';
  mesh.position.y = 1;
  root.add(mesh);

  const rig = rigStaticOperator(root);
  assert.equal(rig.kind, 'bones');
  assert.ok(!root.children.includes(mesh), 'static source mesh should be replaced');
  assert.equal(rig.bones.length, 14);
  assert.ok(rig.leftArm.isBone && rig.rightArm.isBone);
  assert.ok(rig.leftThigh.isBone && rig.rightThigh.isBone);

  const skinned = root.children.find(child => child.isSkinnedMesh);
  assert.ok(skinned, 'replaced geometry should be a SkinnedMesh');
  const indices = skinned.geometry.getAttribute('skinIndex');
  const weights = skinned.geometry.getAttribute('skinWeight');
  assert.equal(indices.count, skinned.geometry.getAttribute('position').count);
  let armVertices = 0;
  for (let vertex = 0; vertex < weights.count; vertex++) {
    const total = weights.getX(vertex) + weights.getY(vertex) + weights.getZ(vertex) + weights.getW(vertex);
    assert.ok(Math.abs(total - 1) < 1e-5, `vertex ${vertex} weights sum to ${total}`);
    for (let slot = 0; slot < 4; slot++) {
      const boneIndex = indices.getComponent(vertex, slot);
      assert.ok(boneIndex < rig.bones.length);
      if (weights.getComponent(vertex, slot) > 0.05 && [rig.leftArm, rig.leftForearm, rig.rightArm, rig.rightForearm].includes(rig.bones[boneIndex])) armVertices++;
    }
  }
  assert.ok(armVertices > 0, 'vertices should be weighted to moving arm bones');
  let animatedVertex = -1, animatedBone = null;
  for (let vertex = 0; vertex < weights.count && animatedVertex < 0; vertex++) {
    for (let slot = 0; slot < 4; slot++) {
      const bone = rig.bones[indices.getComponent(vertex, slot)];
      if (weights.getComponent(vertex, slot) > 0.05 && [rig.leftArm, rig.leftForearm, rig.rightArm, rig.rightForearm].includes(bone)) {
        animatedVertex = vertex;
        animatedBone = bone;
        break;
      }
    }
  }
  const bindPosition = new THREE.Vector3().fromBufferAttribute(skinned.geometry.getAttribute('position'), animatedVertex);
  const before = bindPosition.clone();
  root.updateMatrixWorld(true);
  skinned.skeleton.update();
  skinned.applyBoneTransform(animatedVertex, before);
  animatedBone.rotation.z = 0.8;
  root.updateMatrixWorld(true);
  skinned.skeleton.update();
  const after = bindPosition.clone();
  skinned.applyBoneTransform(animatedVertex, after);
  assert.ok(before.distanceTo(after) > 0.001, 'arm motion should deform weighted vertices');
});

test('degenerate or empty operator roots are safely ignored', () => {
  assert.equal(rigStaticOperator(new THREE.Group()), null);
});
