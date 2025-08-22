import httpx
import os
from typing import Optional
import logging
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

logger = logging.getLogger(__name__)

class PexelsService:
    def __init__(self):
        self.api_key = os.getenv("PEXELS_API_KEY")
        self.base_url = "https://api.pexels.com/v1"
        
    async def search_image(self, query: str) -> Optional[str]:
        """Search for an image based on query and return the URL"""
        if not self.api_key:
            logger.warning("Pexels API key not found")
            return None
            
        try:
            headers = {"Authorization": self.api_key}
            params = {
                "query": query,
                "per_page": 1,
                "size": "medium"
            }
            
            async with httpx.AsyncClient() as client:
                response = await client.get(
                    f"{self.base_url}/search",
                    headers=headers,
                    params=params,
                    timeout=10.0
                )
                
                if response.status_code == 200:
                    data = response.json()
                    photos = data.get("photos", [])
                    if photos:
                        return photos[0]["src"]["medium"]
                else:
                    logger.warning(f"Pexels API error: {response.status_code}")
                    
        except Exception as e:
            logger.error(f"Error fetching image from Pexels: {e}")
            
        return None

# Initialize the service
pexels_service = PexelsService()
