import JWT from "jsonwebtoken"
import { User } from "../models/users.models.js"

export const verifyJWT = async (req,res,next)=>{
 try {
    const Token =  req.cookies.accessToken || req.header("Authorization")?.replace("Beare ","")
    if (!Token) {
       res.status(401).json({
           msg:"Uanuthorized request"
       })
    }
    const decodedToken =  JWT.verify(Token , process.env.ACCESS_TOKEN_SECRET)
    const user =  await User.findById(decodedToken?._id).select("-password -refreshToken")
    if(!user){
          res.status(401).json({
           msg:"Invalid Access Token....!"
       })
    }
    req.user = user;
    next()
 } catch (error) {
    console.log(error);
    
 }
}