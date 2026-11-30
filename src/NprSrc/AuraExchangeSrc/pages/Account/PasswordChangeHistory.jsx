import { useEffect, useState, useMemo } from "react";
import { GetDownlinelogPasswordHistory } from "../../../../api";

const formatDate = (dateStr) => {
  if (!dateStr) return "--";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  const pad = (n) => String(n).padStart(2, "0");
  const year = d.getFullYear();
  const month = pad(d.getMonth() + 1);
  const day = pad(d.getDate());
  const hours = pad(d.getHours());
  const minutes = pad(d.getMinutes());
  const seconds = pad(d.getSeconds());
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
};

const PasswordChangeHistory = () => {
  const [entriesPerPage, setEntriesPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [PassWordHistoryData, setPassWordHistoryData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sortField, setSortField] = useState("dateTime");
  const [sortDirection, setSortDirection] = useState("desc");

  useEffect(() => {
    GetDownlinelogPasswordHistoryFromApi();
  }, []);

  const GetDownlinelogPasswordHistoryFromApi = async () => {
    try {
      setLoading(true);
      const response = await GetDownlinelogPasswordHistory();
      const data = response?.data?.data || response?.data || [];
      if (!response.success && !Array.isArray(data)) {
        throw new Error(
          data.message || "Failed to fetch password history data"
        );
      }
      setPassWordHistoryData(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err.message);
      setPassWordHistoryData([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection("desc");
    }
  };

  const sortedData = useMemo(() => {
    let list = [...PassWordHistoryData];
    if (sortField) {
      list.sort((a, b) => {
        if (sortField === "dateTime") {
          const timeA = new Date(a.createdAt || a.dateTime || 0).getTime();
          const timeB = new Date(b.createdAt || b.dateTime || 0).getTime();
          return sortDirection === "asc" ? timeA - timeB : timeB - timeA;
        } else {
          const valA = String(a.remark || a.remarks || "").toLowerCase();
          const valB = String(b.remark || b.remarks || "").toLowerCase();
          if (valA < valB) return sortDirection === "asc" ? -1 : 1;
          if (valA > valB) return sortDirection === "asc" ? 1 : -1;
          return 0;
        }
      });
    }
    return list;
  }, [PassWordHistoryData, sortField, sortDirection]);

  const totalEntries = sortedData.length;
  const totalPages = Math.max(1, Math.ceil(totalEntries / entriesPerPage));
  const startIndex = (currentPage - 1) * entriesPerPage;
  const paginatedData = sortedData.slice(
    startIndex,
    startIndex + entriesPerPage
  );

  const handleEntriesChange = (value) => {
    setEntriesPerPage(Number(value));
    setCurrentPage(1);
  };

  return (
    <div className="p-1 sm:p-4 max-w-full space-y-4 mt-2 sm:mt-4">
      {/* Bottom Table Card */}
      <div className="border border-[#cdd5dc] rounded-[4px] bg-white overflow-hidden shadow-none">
        {/* Header */}
        <div className="bg-[linear-gradient(-180deg,_#2E4B5E_0%,_#243A48_82%)] px-3.5 py-2">
          <h2 className="text-white text-[14px] font-bold tracking-wide m-0">
            Password Change History
          </h2>
        </div>

        {/* Show Entries */}
        <div className="py-2.5 flex items-center justify-center gap-1.5 text-[14px] text-[#333]">
          <span>Show</span>
          <div className="relative inline-flex items-center">
            <select
              value={entriesPerPage}
              onChange={(e) => handleEntriesChange(e.target.value)}
              className="h-[28px] pl-2 pr-8 bg-white border border-[#cdd5dc] rounded-[3px] text-[13px] text-[#333] appearance-none focus:outline-none cursor-pointer"
            >
              <option value="10">10</option>
              <option value="25">25</option>
              <option value="50">50</option>
              <option value="100">100</option>
            </select>
            <div className="pointer-events-none absolute right-1.5 flex items-center text-black">
              <svg
                className="w-4 -mr-2 h-4 text-black"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </div>
          </div>
          <span>entries</span>
        </div>

        {/* Table Content */}
        <div className="px-2 sm:px-4 pb-2 bg-white w-full">
          <table
            className="w-full table-fixed"
            style={{
              borderCollapse: "collapse",
              border: "1px solid #c8ced3",
            }}
          >
            <thead>
              <tr style={{ backgroundColor: "#e0e6e6" }}>
                <th
                  onClick={() => handleSort("dateTime")}
                  className="relative px-2 sm:px-3 py-2 sm:py-2.5 text-center text-black font-bold text-[13px] sm:text-[14px] w-1/2 cursor-pointer select-none"
                  style={{
                    borderRight: "1px solid #c8ced3",
                    borderBottom: "1px solid #111111",
                  }}
                  scope="col"
                >
                  <span>Date/Time</span>
                  <span className="absolute right-2.5 sm:right-3.5 top-1/2 -translate-y-1/2 flex items-center pointer-events-none">
                    <svg
                      className="w-[11px] h-[19px] shrink-0"
                      viewBox="0 0 16 28"
                    >
                      <polygon
                        points="8,1 1,13 15,13"
                        fill={
                          sortField === "dateTime" && sortDirection === "asc"
                            ? "#4a5358"
                            : "#b0bcc2"
                        }
                      />
                      <polygon
                        points="1,15 15,15 8,27"
                        fill={
                          sortField === "dateTime" && sortDirection === "desc"
                            ? "#4a5358"
                            : "#b0bcc2"
                        }
                      />
                    </svg>
                  </span>
                </th>
                <th
                  onClick={() => handleSort("remark")}
                  className="relative px-2 sm:px-3 py-2 sm:py-2.5 text-center text-black font-bold text-[13px] sm:text-[14px] w-1/2 cursor-pointer select-none"
                  style={{
                    borderBottom: "1px solid #111111",
                  }}
                  scope="col"
                >
                  <span>Remark</span>
                  <span className="absolute right-2.5 sm:right-3.5 top-1/2 -translate-y-1/2 flex items-center pointer-events-none">
                    <svg
                      className="w-[11px] h-[19px] shrink-0"
                      viewBox="0 0 16 28"
                    >
                      <polygon
                        points="8,1 1,13 15,13"
                        fill={
                          sortField === "remark" && sortDirection === "asc"
                            ? "#4a5358"
                            : "#b0bcc2"
                        }
                      />
                      <polygon
                        points="1,15 15,15 8,27"
                        fill={
                          sortField === "remark" && sortDirection === "desc"
                            ? "#4a5358"
                            : "#b0bcc2"
                        }
                      />
                    </svg>
                  </span>
                </th>
              </tr>
            </thead>
            <tbody>
              {paginatedData.length > 0 ? (
                paginatedData.map((row, index) => (
                  <tr
                    key={row.id || index}
                    className="text-[13px] text-black bg-white"
                  >
                    <td
                      className="px-2 sm:px-3 py-2.5 text-center"
                      style={{
                        borderRight: "1px solid #c8ced3",
                        borderBottom: "1px solid #c8ced3",
                      }}
                    >
                      {formatDate(row?.createdAt || row?.dateTime)}
                    </td>
                    <td
                      className="px-2 sm:px-3 py-2.5 text-center"
                      style={{ borderBottom: "1px solid #c8ced3" }}
                    >
                      {row?.remark || row?.remarks || "--"}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={2}
                    className="py-2.5 sm:py-3 text-center text-black font-normal text-[13px] sm:text-[14px]"
                    style={{ borderBottom: "2px solid #8e9ca6" }}
                  >
                    {loading ? "Loading..." : "No data!"}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Info & Pagination */}
        <div className="text-center text-[14px] text-[#222222] pt-3 pb-2">
          Showing {totalEntries > 0 ? startIndex + 1 : 0} to{" "}
          {Math.min(startIndex + entriesPerPage, totalEntries)} of{" "}
          {totalEntries} entries
        </div>

        <div className="flex items-center justify-center gap-7 text-[14px] text-[#222222] pb-4 pt-1">
          <button
            type="button"
            disabled={currentPage <= 1 || totalEntries === 0}
            onClick={() => setCurrentPage(1)}
            className="text-[#646464] hover:text-black hover:underline cursor-pointer disabled:cursor-not-allowed"
          >
            First
          </button>
          <button
            type="button"
            disabled={currentPage <= 1 || totalEntries === 0}
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            className="text-[#646464] hover:text-black hover:underline cursor-pointer disabled:cursor-not-allowed"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={currentPage >= totalPages || totalEntries === 0}
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            className="text-[#646464] hover:text-black hover:underline cursor-pointer disabled:cursor-not-allowed"
          >
            Next
          </button>
          <button
            type="button"
            disabled={currentPage >= totalPages || totalEntries === 0}
            onClick={() => setCurrentPage(totalPages)}
            className="text-[#646464] hover:text-black hover:underline cursor-pointer disabled:cursor-not-allowed"
          >
            Last
          </button>
        </div>
      </div>
    </div>
  );
};

export default PasswordChangeHistory;
