import { connected } from "../../api/client"
import { apiProvider } from "./api-provider"
import { demoProvider } from "./demo-provider"
import { isPreview } from "../../preview/mode"
import { previewProvider } from "../../preview/data"

export const dashboardProvider = isPreview
  ? previewProvider
  : connected
    ? apiProvider
    : demoProvider
