import { connected } from "../../api/client"
import { apiProvider } from "./api-provider"
import { demoProvider } from "./demo-provider"

export const dashboardProvider = connected ? apiProvider : demoProvider
