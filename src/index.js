import app from "./app.js";
import connectDB from "./db/db.js";
import dotenv from "dotenv";
dotenv.config()
connectDB()
.then(()=>{
    app.listen(process.env.PORT , ()=>{
        console.log(`SERVER IS RUNING AT PORT ${process.env.PORT}`);
        
    })
})
.catch((error)=>{
    console.log(`MONGODB connection feild` , error);
    
})