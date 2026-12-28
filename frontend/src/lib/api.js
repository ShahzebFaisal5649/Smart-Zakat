export class ApiError extends Error {
  constructor(status, message, code) { super(message); this.status = status; this.code = code; }
}

let onSignedOut = () => {};
export const whenSignedOut = (fn) => { onSignedOut = fn; };

export async function api(path, { method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method, credentials: 'same-origin',
      headers: { 'X-Requested-With': 'smart-zakat', ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'We could not reach the server. Check your connection and try again.');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) {
    if (res.status === 401 && path !== '/signin') onSignedOut();
    throw new ApiError(res.status, data?.error || 'The server did not respond properly. Please try again.', data?.code);
  }
  return data;
}

export const fileToDataUrl = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(new Error('That file could not be read.'));
  reader.readAsDataURL(file);
});

// Phone photos are often larger than the upload limit, so large images are resized first.
export async function prepareUpload(file, maxBytes) {
  if (file.size <= maxBytes) return { filename: file.name, data: await fileToDataUrl(file) };
  if (!file.type.startsWith('image/')) throw new Error(`${file.name} is larger than ${(maxBytes / 1048576).toFixed(1).replace('.0', '')} MB.`);
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 1800 / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
  const data = canvas.toDataURL('image/jpeg', 0.8);
  if (data.length * 0.75 > maxBytes) throw new Error(`${file.name} is too large even after resizing.`);
  return { filename: file.name.replace(/\.\w+$/, '.jpg'), data };
}
