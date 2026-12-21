const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const SCRIPT_DIR = __dirname;
const IMAGE_DIR = path.join(SCRIPT_DIR, 'images');
const DEFAULT_FOLDER = 'usine-a-contenu';
const SELF_TEST = {
  params: { folder: 'test', public_id: 'abc', timestamp: 1 },
  secret: 'secret',
  expected: '74f316c890402f99c833d9c9aab18d01341333a3',
};

function parseEnvFile(file) {
  const values = {};
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const separator = trimmed.indexOf('=');
    if (separator < 1) continue;
    const key = trimmed.slice(0, separator).trim();
    let value = trimmed.slice(separator + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    values[key] = value;
  }
  return values;
}

function loadConfig() {
  const values = {};
  const roots = [SCRIPT_DIR, path.dirname(SCRIPT_DIR), path.dirname(path.dirname(SCRIPT_DIR))];
  for (const root of roots) {
    const file = path.join(root, '.env');
    if (fs.existsSync(file)) Object.assign(values, parseEnvFile(file));
  }
  Object.assign(values, process.env);
  const cloudinaryUrl = values.CLOUDINARY_URL;
  if (!cloudinaryUrl) {
    throw new Error('CLOUDINARY_URL manquante : copier .env.example vers .env dans ce dossier.');
  }
  let url;
  try {
    url = new URL(cloudinaryUrl);
  } catch {
    throw new Error('CLOUDINARY_URL invalide (attendu: cloudinary://key:secret@cloud_name).');
  }
  if (url.protocol !== 'cloudinary:') {
    throw new Error('CLOUDINARY_URL invalide (protocole cloudinary: attendu).');
  }
  const config = {
    apiKey: decodeURIComponent(url.username),
    apiSecret: decodeURIComponent(url.password),
    cloudName: url.hostname,
  };
  if (!config.apiKey || !config.apiSecret || !config.cloudName) {
    throw new Error('CLOUDINARY_URL incomplète (clé, secret ou cloud_name manquant).');
  }
  return config;
}

function signParams(params, secret) {
  const toSign = Object.entries(params)
    .filter(([key, value]) => !['file', 'api_key', 'signature'].includes(key) && value !== '' && value !== null && value !== undefined)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join('&');
  return {
    toSign,
    signature: crypto.createHash('sha1').update(toSign + secret).digest('hex'),
  };
}

function slugify(value) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function mimeType(file) {
  return {
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
  }[path.extname(file).toLowerCase()] || 'application/octet-stream';
}

function listImages() {
  return fs.readdirSync(IMAGE_DIR)
    .filter((name) => /\.(png|jpe?g|webp)$/i.test(name))
    .map((name) => path.join(IMAGE_DIR, name))
    .sort();
}

async function upload(file, config, folder, dryRun, publicIdOverride) {
  const name = path.basename(file, path.extname(file));
  const publicId = slugify(publicIdOverride || name);
  if (!publicId) throw new Error(`Nom de fichier invalide pour public_id: ${file}`);
  const params = {
    folder: slugify(folder) || DEFAULT_FOLDER,
    public_id: publicId,
    timestamp: Math.floor(Date.now() / 1000),
  };
  const { toSign, signature } = signParams(params, config.apiSecret);
  if (dryRun) {
    return { file, cloud_name: config.cloudName, ...params, to_sign: toSign, signature };
  }

  const form = new FormData();
  form.append('file', new Blob([fs.readFileSync(file)], { type: mimeType(file) }), path.basename(file));
  form.append('api_key', config.apiKey);
  form.append('timestamp', String(params.timestamp));
  form.append('folder', params.folder);
  form.append('public_id', params.public_id);
  form.append('signature', signature);

  let response;
  try {
    response = await fetch(`https://api.cloudinary.com/v1_1/${config.cloudName}/image/upload`, {
      method: 'POST',
      body: form,
    });
  } catch (error) {
    throw new Error(`Upload Cloudinary impossible: ${error.cause?.code || error.message}`);
  }
  const text = await response.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = null;
  }
  if (!response.ok || !data || data.error) {
    const detail = data && data.error ? data.error.message : text.slice(0, 300);
    throw new Error(`Cloudinary ${response.status}: ${detail}`);
  }
  return {
    file,
    url: data.secure_url,
    public_id: data.public_id,
    width: data.width,
    height: data.height,
    bytes: data.bytes,
  };
}

function parseArgs(argv) {
  const args = { files: [], dryRun: false, folder: DEFAULT_FOLDER, manifest: null, selfTest: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--help') args.help = true;
    else if (arg === '--dry-run') args.dryRun = true;
    else if (arg === '--self-test') args.selfTest = true;
    else if (arg === '--folder') args.folder = argv[++index];
    else if (arg === '--manifest') args.manifest = argv[++index];
    else if (arg.startsWith('--')) throw new Error(`Option inconnue: ${arg}`);
    else args.files.push(arg);
  }
  return args;
}

function writeManifest(file, results) {
  const manifest = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  for (const result of results) {
    if (result.url) manifest[result.file] = result;
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(manifest, null, 2)}\n`);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    process.stdout.write(`Usage: node cloudinary-upload.js [image.png ...] [--folder name] [--manifest path] [--dry-run] [--self-test]\nSans image: uploade toutes les images du dossier images/.\n`);
    return;
  }
  if (args.selfTest) {
    const actual = signParams(SELF_TEST.params, SELF_TEST.secret).signature;
    if (actual !== SELF_TEST.expected) throw new Error(`Auto-test signature échoué: ${actual}`);
    process.stdout.write('Auto-test signature OK\n');
    return;
  }

  const config = loadConfig();
  const files = args.files.length ? args.files : listImages();
  if (!files.length) throw new Error('Aucune image à uploader.');
  for (const file of files) {
    if (!fs.existsSync(file)) throw new Error(`Fichier introuvable: ${file}`);
  }

  const results = [];
  for (const file of files) {
    results.push(await upload(file, config, args.folder, args.dryRun));
  }
  if (args.manifest && !args.dryRun) writeManifest(args.manifest, results);
  for (const result of results) process.stdout.write(`${JSON.stringify(result)}\n`);
}

main().catch((error) => {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
});
