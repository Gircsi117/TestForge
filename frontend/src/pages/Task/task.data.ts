import type { LoaderFunctionArgs } from "react-router";

import { getTask } from "../../services/task.service";

export const taskEditLoader = ({ params }: LoaderFunctionArgs) => getTask(params.taskId ?? "");
