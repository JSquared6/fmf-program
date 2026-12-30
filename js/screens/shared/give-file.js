import { SECOND_MS } from '../../lib/time.js';

const KEEP_MS = 60 * SECOND_MS; // time for a slow phone to write the file

/** Downloads a file made in the app. */
export function saveBlob(blob, name) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), KEEP_MS);
}

/**
 * Opens the phone's share sheet with a file.
 * @param {File} file
 * @param {string} title
 * @returns {Promise<'shared'|'closed'|''>} 'closed' when the user changed their mind; '' when this phone can't share files, or
 *   refused
 */
export async function shareFile(file, title) {
  try {
    if (!navigator.canShare?.({ files: [file] })) return '';
    await navigator.share({ files: [file], title });
    return 'shared';
  } catch (error) {
    return error?.name === 'AbortError' ? 'closed' : '';
  }
}
