import axios from "axios";
export const API_HOST =
  process.env.NEXT_PUBLIC_API_URL?.replace("/api", "") ||
  "http://localhost:3000/api";
export const apiClient = axios.create({
  baseURL: API_HOST,
});

export interface JobInfo {
  jobId: string;
  status: "pending" | "completed" | "failed";
  createdAt: string;
  finishedAt: string | null;
  file: {
    fileName: string;
    publicUrl: string | null;
    sizeBytes: number | null;
  };
  error: string | null;
}

export const jobApi = {
  createPdfJob: async (text: string): Promise<JobInfo> => {
    const { data } = await apiClient.post<JobInfo>("/pdf-jobs", { text });
    return data;
  },
  getJobStatus: async (id: string): Promise<JobInfo> => {
    const { data } = await apiClient.get<JobInfo>(`/pdf-jobs/${id}`);
    return data;
  },
  getAllJobs: async (): Promise<JobInfo[]> => {
    const { data } = await apiClient.get<JobInfo[]>("/pdf-jobs");
    return data;
  },
};
