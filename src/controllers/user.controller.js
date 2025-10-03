import { User } from "../models/users.models.js";
import uploadOnCloudinary from "../utils/cloudinary.js";
import jwt from "jsonwebtoken";
const generateAccessAndRefereshTokens = async (userId) => {
  try {
    const user = await User.findById(userId);
    const accessToken = user.generateAccessToken();
    const refershToken = user.generateRefreshToken();
    user.refreshToken = refershToken;
    await user.save({ validateBeforeSave: false });
    return { accessToken, refershToken };
  } catch (error) {
    console.log("genetateing access and referesh token ", error);
  }
};
export const registerUser = async (req, res) => {
  try {
    const { username, email, fullname, password } = req.body;

    // Input validation
    if (
      [fullname, username, email, password].some(
        (field) => !field || field.trim() === ""
      )
    ) {
      return res.status(400).json({ msg: "All fields are required" });
    }

    // Check if user already exists
    const existedUser = await User.findOne({
      $or: [{ username }, { email }],
    });

    if (existedUser) {
      return res.status(409).json({
        msg: "User with email or username already exists",
      });
    }

    // Get uploaded files
    const avatarPath = req.files?.avatar[0]?.path;
    // const coverImagePath = req.files?.coverImage[0]?.path;
    let coverImagePath;
    if (
      req.files &&
      Array.isArray(req.files.coverImage) &&
      req.files.coverImage.length > 0
    ) {
      coverImagePath = req.files.coverImage[0].path;
    }
    // console.log("req.files:", req.files);
    //   console.log("avatarPath:", req.files?.avatar?.[0]?.path);

    if (!avatarPath) {
      return res.status(400).json({
        msg: "Avatar is required!",
      });
    }

    // Upload to Cloudinary
    const avatar = await uploadOnCloudinary(avatarPath);
    const coverImage = coverImagePath
      ? await uploadOnCloudinary(coverImagePath)
      : null;

    if (!avatar || !avatar.url) {
      return res.status(400).json({ msg: "Avatar upload failed!" });
    }

    // Create user in DB
    const user = await User.create({
      fullname,
      avatar: avatar.url,
      coverImage: coverImage?.url || "",
      email,
      password,
      username: username.toLowerCase(),
    });

    const createdUser = await User.findById(user._id).select(
      "-password -refreshToken"
    );

    if (!createdUser) {
      return res.status(500).json({
        msg: "Something went wrong while registering user",
      });
    }

    return res.status(201).json({
      msg: "User registered successfully! 📍",
      data: createdUser,
    });
  } catch (error) {
    console.error("Registration error:", error);
    return res.status(500).json({
      msg: "Internal server error",
      error: error.message,
    });
  }
};

export const Login = async (req, res) => {
  const { username, email, password } = req.body;
  if (!username && !email) {
    return res.status(400).json({ msg: "Username and Email is required....!" });
  }
  try {
    const existedUser = await User.findOne({
      $or: [{ username }, { email }],
    });

    if (!existedUser) {
      return res.status(404).json({
        msg: "User is not found...!",
      });
    }
    const isPasswordValid = existedUser.isPasswordCorrect(password);
    if (!isPasswordValid) {
      res.status(404).json({
        msg: "Invalid user credentials",
      });
    }
    const { accessToken, refershToken } = await generateAccessAndRefereshTokens(
      existedUser._id
    );
    const loggedInUser = await User.findById(existedUser._id).select(
      "-password -refreshToken"
    );
    const options = {
      httpOnly: true,
      secure: true,
    };
    return res
      .status(200)
      .cookie("accessToken", accessToken, options)
      .cookie("refreshToken", refershToken)
      .json({
        msg: "User logged In successfully..!",
        user: loggedInUser,
        accessToken,
        refershToken,
      });
  } catch (error) {
    console.log(error);
  }
};

export const LogOutUser = async (req, res) => {
  User.findByIdAndUpdate(
    req.user._id,
    {
      $set: {
        refershToken: null,
      },
    },
    {
      new: true,
    }
  );
  const options = {
    httpOnly: true,
    secure: true,
  };
  return res
    .status(200)
    .clearCookie("refreshToken", options)
    .clearCookie("accessToken", options)
    .json({
      msg: "User LogedOut seccfully...!",
    });
};
export const refreshAccessToken = async (req, res) => {
  const incomingRefreshToken =
    req.cookies.refreshToken || req.body.refreshToken;
  if (!incomingRefreshToken) {
    res.status(401).json({
      msg: "unauthorized request...!",
    });
  }
  try {
    const decodedToken = jwt.verify(
      incomingRefreshToken,
      process.env.REFRESH_TOKEN_SECRET
    );
    const user = await User.findById(decodedToken?._id);
    if (!user) {
      res.status(401).json({
        msg: "invalid refresh token ...!",
      });
    }
    if (incomingRefreshToken !== user.refreshToken) {
      res.status(401).json({
        msg: "refresh token expired...!",
      });
    }
    const options = {
      httpOnly: true,
      secure: true,
    };
    const { accessToken, newrefreshToken } =
      await generateAccessAndRefereshTokens(user._id);
    return res
      .status(200)
      .cookie("accessToken", accessToken, options)
      .cookie("refreshToken", newrefreshToken, options)
      .json({
        accessToken,
        newrefreshToken,
        msg: "Access token refreshed",
      });
  } catch (error) {
    console.log(error);
  }
};

export const changeCureentPassword = async (req, res) => {
  const { oldPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id);
  const isPasswordCorrect = await user.isPasswordCorrect(oldPassword);
  if (!isPasswordCorrect) {
    res.status(401).json({
      msg: "Invalid old password",
    });
  }
  user.password = newPassword;
  await user.save({ validateBeforeSave: false });
  return res.status(200).json({
    msg: "Password change successfully...!",
  });
};

export const getCureentUser = async (req, res) => {
  return res.status(200).json({
    user: req?.user,
  });
};

export const updateAccountDelete = async (req, res) => {
  const { fullname, email } = req.body;
  if (!fullname || !email) {
    res.status(400).json({
      msg: "FullName and Email is required...!",
    });
  }
  const user = User.findByIdAndUpdate(
    req?.user?._id,
    {
      $set: {
        fullname: fullname,
        email: email,
      },
    },
    { new: true }
  ).select("-password");
  return res.status(200).json({
    msg: "User Update Successfully...!",
    user: user,
  });
};

export const updateUserAvatar = async (req, res) => {
  const avatarPath = req?.file?.path;
  if (!avatarPath) {
    res.status(400).json({
      msg: "Avatar file is missing...!",
    });
  }
  const avatar = await uploadOnCloudinary(avatarPath);
  if (!avatar.url) {
    res.status(400).json({
      msg: "Error while uploading avatar",
    });
  }
  const user = await User.findByIdAndUpdate(
    req.user._id,
    {
      $set: {
        avatar: avatar?.url,
      },
    },
    {
      new: true,
    }
  ).select("-password");
  res.status(200).json({
    msg: "User Avatar Image Update Successfully...!",
    user: user,
  });
};

export const updateUserCoverImage = async (req, res) => {
  const coverImagePathPath = req?.file?.path;
  if (!coverImagePathPath) {
    res.status(400).json({
      msg: "Avatar file is missing...!",
    });
  }
  const coverImage = await uploadOnCloudinary(coverImagePathPath);
  if (!coverImage.url) {
    res.status(400).json({
      msg: "Error while uploading avatar",
    });
  }
  const user = await User.findByIdAndUpdate(
    req.user._id,
    {
      $set: {
        coverImage: coverImage?.url,
      },
    },
    {
      new: true,
    }
  ).select("-password");

  res.status(200).json({
    msg: "User Cover Image Update Successfully...!",
    user: user,
  });
};
