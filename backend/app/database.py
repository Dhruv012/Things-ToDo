from prisma import Prisma
from typing import Optional

prisma_client: Optional[Prisma] = None


async def get_prisma() -> Prisma:
    global prisma_client
    if prisma_client is None:
        prisma_client = Prisma()
        await prisma_client.connect()
    return prisma_client


async def disconnect_prisma():
    global prisma_client
    if prisma_client and prisma_client.is_connected():
        await prisma_client.disconnect()