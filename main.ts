import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from "zod";


const server = new McpServer({
  name: "Weather Server",
  version: "1.0.0"
});


server.tool(
  "get-weather",
  "Tool to get the weather of a city",
  {
    city: z.string().describe("The name of the city to get the weather for"),
  },
  async ({ city }) => {
    try {
      const geoResponse = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${city}&count=1&language=en&format=json`
      );

      const geoData = await geoResponse.json();

      if (!geoData.results || geoData.results.length === 0) {
        return {
          content: [
            {
              type: "text",
              text: `City "${city}" not found.`,
            },
          ],
        };
      }

      const { latitude, longitude } = geoData.results[0];

      const weatherResponse = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code&hourly=temperature_2m,precipitation&forecast_days=1`
      );

      const weatherData = await weatherResponse.json();

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(weatherData, null, 2),
          },
        ],
      };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : String(error);

      return {
        content: [
          {
            type: "text",
            text: `Error fetching weather data: ${message}`,
          },
        ],
      };
    }
  }
);


server.tool(
  "get-forecast",
  "Get 7-day weather forecast",
  {
    city: z.string()
  },
  async ({ city }) => {
    const geo = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${city}&count=1&language=en&format=json`
    ).then(r => r.json());

    if (!geo.results?.length) {
      return {
        content: [{ type: "text", text: "City not found" }]
      };
    }

    const { latitude, longitude } = geo.results[0];

    const data = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&forecast_days=7&timezone=auto`
    ).then(r => r.json());

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(data.daily, null, 2)
        }
      ]
    };
  }
);

const transport = new StdioServerTransport();
server.connect(transport);