import { handleApiRequest } from "../../../api/index";

export function loader({ request }: { request: Request }) {
  return handleApiRequest(request);
}

export function action({ request }: { request: Request }) {
  return handleApiRequest(request);
}
