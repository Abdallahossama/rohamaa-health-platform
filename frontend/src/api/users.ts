import fetchWithAuth from "../lib/apiClient";

const API_BASE = process.env.NEXT_PUBLIC_BACKEND_API;

export interface User {
  _id?: string;
  personId: string;
  name: string;
  email: string;
  password?: string;
  role: string;
  status: string;
  dateAdded: string;
  createdAt?: string;
  updatedAt?: string;
}

export const getUsers = async (): Promise<User[]> => {
  const response = await fetchWithAuth(`${API_BASE}/users`);
  if (!response.ok) {
    throw new Error("فشل في جلب المستخدمين");
  }
  return response.json();
};

// Alias for backwards compatibility
export const fetchUsers = getUsers;

export const getUserById = async (id: string) => {
  const res = await fetchWithAuth(`${API_BASE}/users/${id}`);
  if (!res.ok) throw new Error("فشل في جلب بيانات المستخدم");
  return res.json();
};

export const createUser = async (userData: {
  personId: string;
  name: string;
  email: string;
  password: string;
  role: string;
  status: string;
  dateAdded: string;
}) => {
  const res = await fetchWithAuth(`${API_BASE}/users`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(userData),
  });
  if (!res.ok) throw new Error("فشل في إنشاء المستخدم");
  return res.json();
};

export const updateUser = async (
  id: string,
  updatedData: Partial<{
    personId: string;
    name: string;
    email: string;
    password: string;
    role: string;
    status: string;
    dateAdded: string;
  }>
) => {
  const res = await fetchWithAuth(`${API_BASE}/users/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(updatedData),
  });
  if (!res.ok) throw new Error("فشل في تحديث بيانات المستخدم");
  return res.json();
};

export const deleteUser = async (id: string) => {
  const res = await fetchWithAuth(`${API_BASE}/users/${id}`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
  });

  if (!res.ok) throw new Error("فشل في حذف المستخدم");

  // Some APIs return 204 No Content
  const text = await res.text();
  return text ? JSON.parse(text) : null;
};
