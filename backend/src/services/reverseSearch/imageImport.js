/**
 * Image checks shared by uploads and pasted links, and a guarded download for
 * "Paste Image URL".
 *
 * The download only talks to public hosts: every address a hostname resolves
 * to is checked at connect time (so a DNS answer can't change between the
 * check and the request), redirects are followed by hand and re-checked, and
 * the body is capped while it streams.
 */

const dns = require('node:dns');
const http = require('node:http');
const https = require('node:https');
const net = require('node:net');

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const TIMEOUT_MS = 10000;
const MAX_REDIRECTS = 3;

const httpError = (message, statusCode = 400) => Object.assign(new Error(message), { statusCode });

// The real type from the file's first bytes; never trust the declared one alone.
function sniffImageType(buffer) {
  if (!buffer || buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

function ipv4ToInt(ip) {
  return ip.split('.').reduce((acc, part) => (acc << 8) + Number(part), 0) >>> 0;
}

const PRIVATE_V4 = [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16],
  ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 3],
].map(([base, bits]) => [ipv4ToInt(base), bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0]);

function isPrivateAddress(address) {
  if (net.isIPv4(address)) {
    const n = ipv4ToInt(address);
    return PRIVATE_V4.some(([base, mask]) => ((n & mask) >>> 0) === base);
  }
  if (net.isIPv6(address)) {
    const a = address.toLowerCase();
    const mapped = a.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isPrivateAddress(mapped[1]);
    return a === '::' || a === '::1' || /^f[cd]/.test(a) || /^fe[89ab]/.test(a) || a.startsWith('ff');
  }
  return true;
}

// dns.lookup replacement handed to http(s).request: refuses private targets.
function publicOnlyLookup(hostname, options, callback) {
  dns.lookup(hostname, { ...options, all: true }, (err, addresses) => {
    if (err) return callback(err);
    const list = Array.isArray(addresses) ? addresses : [{ address: addresses, family: options.family }];
    if (!list.length || list.some(({ address }) => isPrivateAddress(address))) {
      return callback(httpError('That link points to a private address and cannot be opened.'));
    }
    if (options.all) return callback(null, list);
    return callback(null, list[0].address, list[0].family);
  });
}

function parseImageUrl(value) {
  let url;
  try {
    url = new URL(String(value || '').trim());
  } catch {
    throw httpError('Paste a full image link that starts with http:// or https://.');
  }
  if (!['http:', 'https:'].includes(url.protocol)) throw httpError('Only http:// and https:// image links are supported.');
  if (url.username || url.password) throw httpError('Image links with a username or password are not supported.');
  if (url.port && !['80', '443'].includes(url.port)) throw httpError('That image link uses an unsupported port.');
  if (net.isIP(url.hostname.replace(/^\[|\]$/g, '')) && isPrivateAddress(url.hostname.replace(/^\[|\]$/g, ''))) {
    throw httpError('That link points to a private address and cannot be opened.');
  }
  return url;
}

function requestOnce(url) {
  return new Promise((resolve, reject) => {
    const client = url.protocol === 'https:' ? https : http;
    const req = client.get(url, {
      lookup: publicOnlyLookup,
      timeout: TIMEOUT_MS,
      headers: { 'User-Agent': 'DigiCloset/1.0 (reverse-fashion-search)', Accept: ALLOWED_MIME_TYPES.join(',') },
    }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        return resolve({ redirect: new URL(res.headers.location, url) });
      }
      if (res.statusCode !== 200) {
        res.resume();
        return reject(httpError(`The image link answered with an error (${res.statusCode}).`, 422));
      }
      const declared = String(res.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
      if (declared && !declared.startsWith('image/')) {
        res.resume();
        return reject(httpError('That link does not point to an image. Copy the image address itself.', 422));
      }
      if (Number(res.headers['content-length']) > MAX_IMAGE_BYTES) {
        res.resume();
        return reject(httpError('That image is larger than 10MB.', 413));
      }
      const chunks = [];
      let size = 0;
      res.on('data', (chunk) => {
        size += chunk.length;
        if (size > MAX_IMAGE_BYTES) {
          req.destroy();
          reject(httpError('That image is larger than 10MB.', 413));
          return;
        }
        chunks.push(chunk);
      });
      res.on('end', () => resolve({ buffer: Buffer.concat(chunks) }));
      res.on('error', reject);
    });
    req.on('timeout', () => req.destroy(httpError('The image link took too long to respond.', 504)));
    req.on('error', (err) => reject(err.statusCode ? err : httpError('That image link could not be opened.', 422)));
  });
}

async function downloadImage(value) {
  let url = parseImageUrl(value);
  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const result = await requestOnce(url);
    if (result.redirect) {
      url = parseImageUrl(result.redirect.href);
      continue;
    }
    const mimeType = sniffImageType(result.buffer);
    if (!mimeType) throw httpError('That link is not a JPG, PNG or WEBP image.', 415);
    const name = decodeURIComponent(url.pathname.split('/').pop() || '') || 'linked-image';
    return { buffer: result.buffer, mimeType, fileName: name.slice(0, 120) };
  }
  throw httpError('That image link redirects too many times.', 422);
}

module.exports = {
  downloadImage, sniffImageType, isPrivateAddress, parseImageUrl, MAX_IMAGE_BYTES, ALLOWED_MIME_TYPES,
};
