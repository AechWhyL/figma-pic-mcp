import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { useGetFigmaImages } from "./get_figma_images.js";

export { useGetFigmaImages };

export const registerTools = (server: McpServer) => {
    useGetFigmaImages(server);
}
