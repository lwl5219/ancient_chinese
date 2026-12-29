import { displayScan, loadGLB } from './stage.js'

export async function buildExhibit(exhibitId) {
  if (exhibitId === 'tripod_ding') return displayScan(await loadGLB('./assets/models/ding.glb'), 6.5, 0.45)
  if (exhibitId === 'bo_bell') return displayScan(await loadGLB('./assets/models/bo_bell.glb'), 7, 0.28)
  if (exhibitId === 'oracle_bone') return displayScan(await loadGLB('./assets/models/oracle_bone.glb'), 7)
  if (exhibitId === 'bronze_ding') return displayScan(await loadGLB('./assets/models/shang_fangyi.glb'), 2.2)
  throw new RangeError(exhibitId)
}
