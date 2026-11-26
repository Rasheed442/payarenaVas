import axios from "axios";
import { attachRefreshInterceptor } from "./http";

const https = () => {
    let options = {
        baseURL: import.meta.env.VITE_BASE_URL,
        headers: {
            "Content-Type": "multipart/form-data",
            Accept: "application/json",
            "Access-Control-Allow-Origin": "*",
        },
    };
    const token = localStorage.getItem("token") || localStorage.getItem("mall-token");
    if (token) {
        options.headers.Authorization = `Bearer ${token}`;
    }
    return attachRefreshInterceptor(axios.create(options));
};

export default https;