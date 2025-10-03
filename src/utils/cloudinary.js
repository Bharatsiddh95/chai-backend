import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs';
import dotenv from "dotenv";
dotenv.config()
cloudinary.config({
  cloud_name: process.env.CLOUD_NAME,
  api_key: process.env.CLOUD_API_KEY,
  api_secret: process.env.CLOUD_API_SECRET,
});

const uploadOnCloudinary = async (filePath) => {
  try {
    if (!filePath) {
      console.error("Cloudinary Upload: File path is missing.");
      return null;
    }

    const res = await cloudinary.uploader.upload(filePath, {
      resource_type: "auto",
    });

    console.log("Cloudinary Upload Successful:", res.url);

    // Clean up local file
    fs.unlinkSync(filePath);

    return res;
  } catch (error) {
    console.error("Cloudinary Upload Failed:", error.message);

    // Clean up if file exists
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    return null;
  }
};

export default uploadOnCloudinary;
