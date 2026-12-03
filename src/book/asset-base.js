let customAssetBase = '';

export function setAssetBase(base) {
  if (!base) {
    customAssetBase = '';
    return;
  }
  customAssetBase = base.endsWith('/') ? base : `${base}/`;
}

export function getAssetBase() {
  return customAssetBase || import.meta.env.BASE_URL || '/';
}
