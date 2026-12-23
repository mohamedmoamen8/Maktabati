const cloudinary = require("cloudinary").v2;
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const multer = require("multer");

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const storageFor = (folder) =>
  new CloudinaryStorage({
    cloudinary,
    params: {
      folder: `maktabati/${folder}`,
      allowed_formats: ["jpg", "png", "webp"],
      transformation: [{ quality: "auto", fetch_format: "auto" }],
    },
  });

const upload = (folder) =>
  multer({
    storage: storageFor(folder),
    limits: { fileSize: 2 * 1024 * 1024 },
  });

module.exports = { upload, cloudinary };
