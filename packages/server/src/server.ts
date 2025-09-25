import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import * as z from "zod"
import Koa from "koa"
import Router from "@koa/router"
import bodyParser from "@koa/bodyparser"
import cors from "@koa/cors"
import dotenv from "dotenv"
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { registerTools } from "./tools/index.js";

const KoaServer = new Koa()
const router = new Router()
dotenv.config()

// const transportPool = new Map<string,StreamableHTTPServerTransport>()

KoaServer.use(bodyParser())
KoaServer.use(async (ctx, next) => {
    console.log(ctx.request.headers)
    try {
        await next()
    } catch (error) {
        console.error("MCP request error:", error)
        ctx.status = 500
        ctx.body = { error: "Internal server error" }
    }
})

router.post("/mcp", async (ctx, next) => {
    console.log("MCP request received")

    // 为每个请求创建新的server实例
    const requestServer = new McpServer({
        name: "demo-server",
        version: "1.0.0",
    })

    registerTools(requestServer);

    const transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: undefined,
    })

    ctx.res.on("close", () => {
        console.log("MCP request closed")
        transport.close()
        requestServer.close()
    })
    await requestServer.connect(transport)
    await transport.handleRequest(ctx.req, ctx.res, ctx.request.body)
    ctx.respond = false
})

KoaServer.use(router.routes())
KoaServer.use(router.allowedMethods())
KoaServer.use(cors({
    allowHeaders: ["host"]
}))

KoaServer.listen(6006, () => {
    console.log("Server is running on port 6006")
})
