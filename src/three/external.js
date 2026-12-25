import * as THREE from 'three'
import { Kit } from './kit.js'
import { patch } from './materials.js'
import { asset } from '../lib/seo.js'

/** Load an uploaded .glb/.gltf and give it the same interface as the procedural models.
 *  Draco, Meshopt and KTX2 are supported. A node with an `explode: [x,y,z]` custom property
 *  moves by that much in the exploded view. */
export async function loadExternal(url, accent, gl, size = 4) {
  const [{ GLTFLoader }, { DRACOLoader }, { KTX2Loader }, { MeshoptDecoder }] = await Promise.all([
    import('three/addons/loaders/GLTFLoader.js'), import('three/addons/loaders/DRACOLoader.js'),
    import('three/addons/loaders/KTX2Loader.js'), import('three/addons/libs/meshopt_decoder.module.js')])
  const draco = new DRACOLoader()
  const ktx = new KTX2Loader().detectSupport(gl)
  const { scene } = await new GLTFLoader().setDRACOLoader(draco).setKTX2Loader(ktx).setMeshoptDecoder(MeshoptDecoder).loadAsync(asset(url))
  draco.dispose(); ktx.dispose()
  const k = new Kit(accent)
  const box = new THREE.Box3().setFromObject(scene), dim = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3())
  const s = size / Math.max(dim.x, dim.y, dim.z)
  const holder = k.part('model')
  scene.position.copy(c).multiplyScalar(-s); scene.scale.setScalar(s)
  holder.g.add(scene)
  scene.traverse((o) => {
    if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.userData.edges = 30; if (o.material?.isMeshStandardMaterial) patch(o.material) }
    const e = o.userData?.explode
    if (Array.isArray(e) && e.length === 3) k.order.push({ g: o, seat: o.position.clone(), ex: new THREE.Vector3(...e), spin: 0, delay: 0 })
  })
  k.floor = (dim.y * s) / 2; k.fit = 1; k.spots = []; k.external = true
  k.explodable = k.order.length > 1
  return k.finish()
}
