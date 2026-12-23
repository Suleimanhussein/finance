const fs = require("fs");
const path = require("path");
const cloudinary = require("cloudinary").v2;
const User = require("../models/User");

const isCloudinaryConfigured = () => {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    return false;
  }
  const placeholders = ["your_cloud_name", "your_api_key", "your_api_secret"];
  return !(
    placeholders.includes(CLOUDINARY_CLOUD_NAME) ||
    placeholders.includes(CLOUDINARY_API_KEY) ||
    placeholders.includes(CLOUDINARY_API_SECRET)
  );
};

const MIME_TO_EXT = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

const removeLocalFileIfExists = async (pictureUrl) => {
  if (!pictureUrl || !pictureUrl.startsWith("/uploads/profiles/")) return;
  const filename = path.basename(pictureUrl);
  const fullPath = path.join(__dirname, "..", "uploads", "profiles", filename);
  try {
    await fs.promises.unlink(fullPath);
  } catch {
    // Ignore missing files
  }
};

const uploadProfile = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        message: "Please select an image",
      });
    }

    const existingUser = await User.findById(req.user.id).select("profilePicture");
    let pictureUrl = "";

    if (isCloudinaryConfigured()) {
      const result = await new Promise((resolve, reject) => {
        cloudinary.uploader
          .upload_stream({ folder: "finance-profiles" }, (error, result) => {
            if (error) {
              reject(error);
            } else {
              resolve(result);
            }
          })
          .end(req.file.buffer);
      });
      pictureUrl = result.secure_url;
    } else {
      const ext = MIME_TO_EXT[req.file.mimetype] || "png";
      const uploadDir = path.join(__dirname, "..", "uploads", "profiles");
      await fs.promises.mkdir(uploadDir, { recursive: true });
      const filename = `${req.user.id}-${Date.now()}.${ext}`;
      await fs.promises.writeFile(path.join(uploadDir, filename), req.file.buffer);
      pictureUrl = `/uploads/profiles/${filename}`;
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { profilePicture: pictureUrl },
      { new: true },
    ).select("-password");

    if (existingUser?.profilePicture && existingUser.profilePicture !== pictureUrl) {
      await removeLocalFileIfExists(existingUser.profilePicture);
    }

    res.json({
      message: "Profile picture uploaded",
      profilePicture: user.profilePicture,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const removeProfilePicture = async (req, res) => {
  try {
    const existingUser = await User.findById(req.user.id).select("profilePicture");
    if (!existingUser) {
      return res.status(404).json({ message: "User not found" });
    }

    await removeLocalFileIfExists(existingUser.profilePicture);

    await User.findByIdAndUpdate(req.user.id, { profilePicture: "" });
    res.json({ message: "Profile picture removed", profilePicture: "" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = uploadProfile;
module.exports.uploadProfile = uploadProfile;
module.exports.removeProfilePicture = removeProfilePicture;
