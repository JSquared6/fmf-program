export function saveBlob(blob, name) {
  const x = document.createElement('a'),
    url = URL.createObjectURL(blob);
  x.href = url;
  x.download = name;
  document.body.appendChild(x);
  x.click();
  x.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
