export function downloadBase64File(contentBase64: string, filename: string, mimeType: string) {
  const link = document.createElement('a');
  link.href = `data:${mimeType};base64,${contentBase64}`;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
