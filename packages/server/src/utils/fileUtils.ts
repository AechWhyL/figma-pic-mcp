import fs from "fs"
import fsp from "fs/promises"

export const checkPathExists = async(path:string)=>{
    try{
        await fsp.access(path)
        return true
    }catch(error){
        return false
    }
}