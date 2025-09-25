export const fetchImage = async (api_params: {
    key: string,
    ids: string,
    scale?: number | undefined,
    format?: string | undefined,
}) => {
    const { key, ids, scale, format } = api_params
    const query = new URLSearchParams({
        key,
        ids,
    })
    scale && query.set('scale', scale.toString())
    format && query.set('format', format)
    let url = `https://api.figma.com/v1/images/${key}`
    query.toString() && (url += `?${query.toString()}`)
    const response = await fetch(url, {
        method: 'GET',
        headers: {
            'X-Figma-Token': `${process.env.FIGMA_ACCESS_TOKEN}`
        },
    })
    return response.json()
}

export const getNodeInfo = async (api_params: {
    key: string,
    ids: string,
    depth?: number | undefined,
}) => {
    const { key, ids, depth } = api_params
    let url = `https://api.figma.com/v1/files/${key}/nodes`
    const query = new URLSearchParams()
    depth && query.set('depth', depth.toString())
    ids && query.set('ids', ids)
    query.toString() && (url += `?${query.toString()}`)
    console.log(url)
    const response = await fetch(url, {
        method: 'GET',
        headers: {
            'X-Figma-Token': `${process.env.FIGMA_ACCESS_TOKEN}`
        },
    })
    const { nodes } = await response.json()
    return nodes || {}

}