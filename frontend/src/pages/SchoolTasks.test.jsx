import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import SchoolTasks from "./SchoolTasks";

const { getMock, deleteMock, patchMock } = vi.hoisted(() => ({
  getMock: vi.fn(),
  deleteMock: vi.fn(),
  patchMock: vi.fn(),
}));

vi.mock("../context/AppContext", () => ({
  useApp: () => ({
    user: { id: "super-user-1", role: "super_user" },
    apps: [],
  }),
}));

vi.mock("../api", () => ({
  default: {
    get: getMock,
    delete: deleteMock,
    patch: patchMock,
  },
}));

function renderTaskList() {
  return render(
    <MemoryRouter initialEntries={["/tasks"]}>
      <Routes>
        <Route path="/tasks" element={<SchoolTasks />} />
      </Routes>
    </MemoryRouter>,
  );
}

const task = {
  id: 12,
  title: "Lengkapi data sekolah",
  description: "Isi formulir semester",
  application_name: "Portal Data",
  application_id: null,
  application_url: null,
  target_url: "https://portal.example.test",
  attachment_name: "panduan.pdf",
  recipient_count: 4,
  completed_count: 1,
  created_at: "2026-11-30T00:00:00.000Z",
};

describe("superadmin school task list", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.confirm = vi.fn(() => true);
  });

  it("searches sent tasks through the API", async () => {
    getMock.mockResolvedValue({ data: { tasks: [], nextCursor: null } });
    renderTaskList();

    fireEvent.change(screen.getByRole("searchbox", { name: "Cari tugas terkirim" }), {
      target: { value: "semester" },
    });

    await waitFor(() => {
      expect(getMock).toHaveBeenLastCalledWith("/api/school-tasks", {
        params: { search: "semester" },
      });
    });
  });

  it("deletes a task after confirmation and refreshes the list", async () => {
    getMock
      .mockResolvedValueOnce({ data: { tasks: [task], nextCursor: null } })
      .mockResolvedValueOnce({ data: { tasks: [], nextCursor: null } });
    deleteMock.mockResolvedValue({ data: { message: "Tugas berhasil dihapus." } });
    renderTaskList();

    fireEvent.click(await screen.findByRole("button", {
      name: "Hapus tugas Lengkapi data sekolah",
    }));

    await waitFor(() => {
      expect(deleteMock).toHaveBeenCalledWith("/api/school-tasks/12");
    });
    expect(window.confirm).toHaveBeenCalled();
    await screen.findByText("Tugas berhasil dihapus.");
    await waitFor(() => {
      expect(screen.queryByText("Lengkapi data sekolah")).toBeNull();
    });
  });

  it("edits a sent task without changing its existing attachment", async () => {
    getMock.mockResolvedValue({ data: { tasks: [task], nextCursor: null } });
    patchMock.mockResolvedValue({ data: { message: "Tugas berhasil diperbarui." } });
    renderTaskList();

    fireEvent.click(await screen.findByRole("button", {
      name: "Edit tugas Lengkapi data sekolah",
    }));
    fireEvent.change(screen.getByDisplayValue("Lengkapi data sekolah"), {
      target: { value: "Perbarui data sekolah" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Simpan perubahan" }));

    await waitFor(() => {
      expect(patchMock).toHaveBeenCalledWith("/api/school-tasks/12", {
        title: "Perbarui data sekolah",
        description: "Isi formulir semester",
        applicationId: "",
        targetUrl: "https://portal.example.test",
      });
    });
  });
});
