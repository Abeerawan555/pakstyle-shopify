'use strict';

// Source filenames are historical. Stage the actual bytes with the matching MIME type.
function imageFormat(bytes) {
  if (bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) {
    return { mimeType: 'image/png', extension: '.png' };
  }
  if (bytes.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex'))) {
    return { mimeType: 'image/jpeg', extension: '.jpg' };
  }
  return null;
}

module.exports = { imageFormat };
