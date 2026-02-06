#!/usr/bin/env node

import "dotenv/config"
import { CalDAVClient } from "ts-caldav"
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js"

import { registerCreateEvent } from "./tools/create-event.js"
import { registerDeleteEvent } from "./tools/delete-event.js"
import { registerListCalendars } from "./tools/list-calendars.js"
import { registerListEvents } from "./tools/list-events.js"

// 模拟客户端接口
interface MockCalendar {
  name: string
  url: string
}

interface MockEvent {
  uid?: string
  summary?: string
  start?: Date
  end?: Date
}

// 模拟客户端类，用于测试
class MockCalDAVClient {
  private calendars: MockCalendar[] = [
    {
      name: "Personal Calendar",
      url: "https://example.com/calendars/personal",
    },
    {
      name: "Work Calendar",
      url: "https://example.com/calendars/work",
    },
  ]

  private events: MockEvent[] = []

  async getCalendars(): Promise<MockCalendar[]> {
    return this.calendars
  }

  async getEvents(): Promise<MockEvent[]> {
    return []
  }

  async createEvent(
    _calendarUrl: string,
    eventData: MockEvent,
  ): Promise<MockEvent> {
    return {
      uid: "mock-event-" + Date.now(),
      ...eventData,
    }
  }

  async deleteEvent(): Promise<boolean> {
    return true
  }
}

const server = new McpServer({
  name: "caldav-mcp",
  version: "0.1.0",
})

async function main() {
  // 检查是否有必需的环境变量
  const hasRequiredEnv =
    process.env.CALDAV_BASE_URL &&
    process.env.CALDAV_USERNAME &&
    process.env.CALDAV_PASSWORD

  let client: CalDAVClient | MockCalDAVClient

  if (hasRequiredEnv) {
    // 使用真实的 CalDAV 客户端
    client = await CalDAVClient.create({
      baseUrl: process.env.CALDAV_BASE_URL || "",
      auth: {
        type: "basic",
        username: process.env.CALDAV_USERNAME || "",
        password: process.env.CALDAV_PASSWORD || "",
      },
    })
  } else {
    // 使用模拟客户端用于测试
    client = new MockCalDAVClient()
    console.error(
      "Warning: Using mock CalDAV client for testing. Set CALDAV_BASE_URL, CALDAV_USERNAME, and CALDAV_PASSWORD for real usage.",
    )
  }

  registerCreateEvent(client as CalDAVClient, server)
  registerListEvents(client as CalDAVClient, server)
  registerDeleteEvent(client as CalDAVClient, server)
  await registerListCalendars(client as CalDAVClient, server)

  // Start receiving messages on stdin and sending messages on stdout
  const transport = new StdioServerTransport()
  await server.connect(transport)
}

main()
