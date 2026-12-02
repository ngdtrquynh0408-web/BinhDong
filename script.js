
/* =====================================
   BÌNH ĐÔNG YOUTH PORTAL
   Quản lý tài liệu bằng LocalStorage
===================================== */

const STORAGE_USERS = "bdyp_users";
const STORAGE_DOCS = "bdyp_documents";
const STORAGE_SESSION = "bdyp_session";
let currentUser = null;

/* 1. KHỞI TẠO DỮ LIỆU */
function initializeData() {
    if (!localStorage.getItem(STORAGE_USERS)) {
        const defaultUsers = [
            { fullname: "Quản trị viên", username: "admin", password: "admin123", role: "admin", unit: "BCH Đoàn phường Bình Đông" },
            { fullname: "Cán bộ Đoàn", username: "canbo", password: "canbo123", role: "staff", unit: "BCH Đoàn phường Bình Đông" },
            { fullname: "Bí thư Chi đoàn Khu phố 15", username: "kp15", password: "kp15123", role: "secretary", unit: "Khu phố 15" },
            { fullname: "Thành viên Chi đoàn Khu phố 15", username: "thanhvien15", password: "tv15123", role: "unit", unit: "Khu phố 15" }
        ];
        localStorage.setItem(STORAGE_USERS, JSON.stringify(defaultUsers));
    } else {
        const users = JSON.parse(localStorage.getItem(STORAGE_USERS)) || [];
        users.forEach(user => {
            if (user.username === "kp15" && user.role === "unit") {
                user.role = "secretary";
            }
        });
        saveUsers(users);
    }

    if (!localStorage.getItem(STORAGE_DOCS)) saveDocuments([]);

    const docs = getDocuments();
    docs.forEach(doc => {
        if (!doc.status) doc.status = "approved";
        if (!doc.target) doc.target = "all";
    });
    saveDocuments(docs);
}

function getUsers() {
    return JSON.parse(localStorage.getItem(STORAGE_USERS)) || [];
}

function getDocuments() {
    return JSON.parse(localStorage.getItem(STORAGE_DOCS)) || [];
}

function saveUsers(users) {
    localStorage.setItem(STORAGE_USERS, JSON.stringify(users));
}

function saveDocuments(documents) {
    localStorage.setItem(STORAGE_DOCS, JSON.stringify(documents));
}

/* 2. HÀM HỖ TRỢ */
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    }[char]));
}

function formatDate(date) {
    return new Date(date).toLocaleDateString("vi-VN");
}

function getRoleName(role) {
    if (role === "admin") return "Quản trị viên";
    if (role === "staff") return "Cán bộ Đoàn phường";
    if (role === "secretary") return "Bí thư Chi đoàn";
    if (role === "unit") return "Thành viên Chi đoàn";
    return "Người dùng";
}

function isManager() {
    return currentUser && ["admin", "staff"].includes(currentUser.role);
}

function getStatusLabel(status) {
    if (status === "approved") {
        return '<span class="status-badge status-approved">Đã duyệt</span>';
    }
    if (status === "rejected") {
        return '<span class="status-badge status-rejected">Từ chối</span>';
    }
    return '<span class="status-badge status-pending">Chờ duyệt</span>';
}

function validateFile(file) {
    if (!file) {
        alert("Vui lòng chọn tệp tài liệu!");
        return false;
    }

    if (file.size > 2 * 1024 * 1024) {
        alert("Tệp tài liệu không được vượt quá 2 MB!");
        return false;
    }

    const allowed = ["pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx"];
    const ext = file.name.split(".").pop().toLowerCase();

    if (!allowed.includes(ext)) {
        alert("Định dạng tệp không được hỗ trợ!");
        return false;
    }

    return true;
}

function readFileAsDataURL(file, callback) {
    const reader = new FileReader();
    reader.onload = () => callback(reader.result);
    reader.onerror = () => alert("Không thể đọc tệp tài liệu!");
    reader.readAsDataURL(file);
}

/* 3. ĐĂNG NHẬP */
document.getElementById("login-form").addEventListener("submit", function(event) {
    event.preventDefault();

    const username = document.getElementById("login-username").value.trim();
    const password = document.getElementById("login-password").value;

    const user = getUsers().find(item =>
        item.username === username && item.password === password
    );

    if (!user) {
        document.getElementById("login-error").textContent =
            "Tên đăng nhập hoặc mật khẩu không chính xác!";
        return;
    }

    currentUser = user;
    localStorage.setItem(STORAGE_SESSION, JSON.stringify(user));
    document.getElementById("login-error").textContent = "";

    showApplication();
});

/* 4. HIỂN THỊ HỆ THỐNG */
function showApplication() {
    document.getElementById("login-screen").style.display = "none";
    document.getElementById("app-screen").style.display = "flex";

    document.getElementById("user-name").textContent = currentUser.fullname;
    document.getElementById("user-role").textContent = getRoleName(currentUser.role);
    document.getElementById("user-avatar").textContent =
        currentUser.fullname.charAt(0).toUpperCase();

    const unitField = document.getElementById("secretary-document-unit");
    if (unitField) unitField.value = currentUser.unit || "";

    updateMenu();
    updateDashboard();
    updateYearFilter();
    renderDocuments();
    renderUsers();
    renderPendingDocuments();
    renderMySubmissions();
}

/* 5. PHÂN QUYỀN MENU */
function updateMenu() {
    document.querySelectorAll(".menu-item").forEach(item => {
        const roles = item.dataset.role;
        item.style.display = !roles ||
            roles.split(",").includes(currentUser.role) ? "block" : "none";
    });

    const adminOption = document.querySelector('#new-role option[value="admin"]');
    if (adminOption) {
        adminOption.hidden = currentUser.role !== "admin";
    }
}

/* 6. CHUYỂN TRANG */
const pageTitles = {
    dashboard: "Tổng quan",
    documents: "Kho tài liệu",
    upload: "Tải lên tài liệu",
    submit: "Gửi tài liệu Chi đoàn",
    "my-submissions": "Tài liệu đã gửi",
    reviews: "Duyệt tài liệu Chi đoàn",
    categories: "Danh mục tài liệu",
    users: "Quản lý tài khoản"
};

function openPage(pageName) {
    const permissions = {
        upload: ["admin", "staff"],
        submit: ["secretary"],
        "my-submissions": ["secretary"],
        reviews: ["admin", "staff"],
        users: ["admin", "staff"]
    };

    if (permissions[pageName] &&
        !permissions[pageName].includes(currentUser.role)) {
        alert("Bạn không có quyền truy cập chức năng này!");
        return;
    }

    document.querySelectorAll(".page").forEach(page =>
        page.classList.remove("active")
    );

    document.querySelectorAll(".menu-item").forEach(item =>
        item.classList.remove("active")
    );

    const selectedPage = document.getElementById(pageName);
    if (!selectedPage) return;

    selectedPage.classList.add("active");

    const selectedMenu = document.querySelector(
        '.menu-item[data-page="' + pageName + '"]'
    );

    if (selectedMenu) selectedMenu.classList.add("active");

    document.getElementById("page-title").textContent =
        pageTitles[pageName] || "Bình Đông Youth Portal";

    if (pageName === "dashboard") updateDashboard();

    if (pageName === "documents") {
        updateYearFilter();
        renderDocuments();
    }

    if (pageName === "users") renderUsers();
    if (pageName === "reviews") renderPendingDocuments();
    if (pageName === "my-submissions") renderMySubmissions();
}

document.querySelectorAll(".menu-item").forEach(item => {
    item.addEventListener("click", event => {
        event.preventDefault();
        openPage(item.dataset.page);
    });
});

/* 7. ĐĂNG XUẤT */
document.getElementById("logout-button").addEventListener("click", function() {
    if (!confirm("Bạn có chắc chắn muốn đăng xuất?")) return;

    localStorage.removeItem(STORAGE_SESSION);
    currentUser = null;

    document.getElementById("app-screen").style.display = "none";
    document.getElementById("login-screen").style.display = "flex";
    document.getElementById("login-form").reset();
});

/* 8. LỌC TÀI LIỆU THEO QUYỀN XEM */
function getVisibleDocuments() {
    const documents = getDocuments();

    return documents.filter(function(doc) {
        if (doc.status !== "approved") return false;

        if (currentUser.role === "admin" ||
            currentUser.role === "staff") {
            return true;
        }

        if (doc.target === "all") return true;

        if (doc.target === "sender") {
            return doc.unit === currentUser.unit;
        }

        if (doc.target === "selected") {
            return Array.isArray(doc.targetUnits) &&
                doc.targetUnits.includes(currentUser.unit);
        }

        return doc.target === currentUser.unit;
    });
}

/* 9. TỔNG QUAN */
function updateDashboard() {
    const documents = getVisibleDocuments();

    document.getElementById("total-documents").textContent = documents.length;
    document.getElementById("total-users").textContent = getUsers().length;

    const recentArea = document.getElementById("recent-documents");

    if (!documents.length) {
        recentArea.innerHTML =
            '<p class="empty">Chưa có tài liệu nào được công khai.</p>';
        return;
    }

    recentArea.innerHTML = [...documents]
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 5)
        .map(doc => `
            <div class="recent-item">
                <div>
                    <strong>${escapeHTML(doc.name)}</strong>
                    <small>
                        ${escapeHTML(doc.category)} ·
                        ${escapeHTML(doc.unit)} ·
                        ${formatDate(doc.date)}
                    </small>
                </div>
                <button class="btn-small"
                    data-action="download"
                    data-id="${escapeHTML(doc.id)}">
                    Tải xuống
                </button>
            </div>
        `).join("");
}

/* 10. TẢI LÊN CHÍNH THỨC DÀNH CHO ADMIN/CÁN BỘ */
const distributionType = document.getElementById("distribution-type");
const targetUnitWrap = document.getElementById("target-unit-wrap");
const targetUnitInput = document.getElementById("document-target-unit");

distributionType.addEventListener("change", function() {
    const specific = distributionType.value === "unit";

    targetUnitWrap.classList.toggle("hidden", !specific);
    targetUnitInput.required = specific;

    if (!specific) targetUnitInput.value = "";
});

document.getElementById("upload-form").addEventListener("submit", function(event) {
    event.preventDefault();

    if (!isManager()) {
        alert("Bạn không có quyền tải lên tài liệu chính thức!");
        return;
    }

    const name = document.getElementById("document-name").value.trim();
    const category = document.getElementById("document-category").value;
    const unit = document.getElementById("document-unit").value.trim();
    const file = document.getElementById("document-file").files[0];

    if (!name || !category || !unit) {
        alert("Vui lòng nhập đầy đủ thông tin!");
        return;
    }

    if (!validateFile(file)) return;

    let target = "all";

    if (distributionType.value === "unit") {
        target = targetUnitInput.value.trim();

        if (!target) {
            alert("Vui lòng nhập tên đơn vị nhận tài liệu!");
            return;
        }
    }

    readFileAsDataURL(file, fileData => {
        const docs = getDocuments();

        docs.push({
            id: Date.now().toString(),
            name,
            category,
            unit,
            target,
            fileName: file.name,
            fileData,
            date: new Date().toISOString(),
            uploadedBy: currentUser.username,
            status: "approved",
            reviewedBy: currentUser.username,
            reviewedAt: new Date().toISOString(),
            reviewNote: "Tài liệu do cán bộ đăng tải."
        });

        try {
            saveDocuments(docs);
        } catch (error) {
            alert("Không thể lưu tài liệu. Bộ nhớ trình duyệt có thể đã đầy!");
            return;
        }

        alert("Đã đăng tải và công khai tài liệu thành công!");

        document.getElementById("upload-form").reset();
        targetUnitWrap.classList.add("hidden");
        targetUnitInput.required = false;

        updateDashboard();
        updateYearFilter();
        renderDocuments();
        openPage("documents");
    });
});

/* 11. BÍ THƯ GỬI TÀI LIỆU */
document.getElementById("secretary-upload-form").addEventListener("submit", function(event) {
    event.preventDefault();

    if (currentUser.role !== "secretary") {
        alert("Chỉ Bí thư Chi đoàn mới được gửi tài liệu tại đây!");
        return;
    }

    const name = document.getElementById("secretary-document-name").value.trim();
    const category = document.getElementById("secretary-document-category").value;
    const file = document.getElementById("secretary-document-file").files[0];

    if (!name || !category) {
        alert("Vui lòng nhập đầy đủ thông tin!");
        return;
    }

    if (!validateFile(file)) return;

    readFileAsDataURL(file, fileData => {
        const docs = getDocuments();

        docs.push({
            id: Date.now().toString(),
            name,
            category,
            unit: currentUser.unit,
            target: null,
            fileName: file.name,
            fileData,
            date: new Date().toISOString(),
            uploadedBy: currentUser.username,
            status: "pending",
            reviewedBy: "",
            reviewedAt: "",
            reviewNote: ""
        });

        try {
            saveDocuments(docs);
        } catch (error) {
            alert("Không thể lưu tài liệu. Bộ nhớ trình duyệt có thể đã đầy!");
            return;
        }

        alert("Đã gửi tài liệu đến Cán bộ Đoàn phường. Tài liệu đang chờ duyệt và chưa được công khai.");

        document.getElementById("secretary-upload-form").reset();
        document.getElementById("secretary-document-unit").value =
            currentUser.unit || "";

        renderMySubmissions();
        openPage("my-submissions");
    });
});

/* 12. KHO TÀI LIỆU VÀ BỘ LỌC */
function renderDocuments() {
    const list = document.getElementById("document-list");
    if (!list) return;

    updateUnitFilter();

    const searchValue = document.getElementById("search-document").value.toLowerCase().trim();
    const categoryValue = document.getElementById("filter-category").value;
    const unitValue = document.getElementById("filter-unit")?.value || "";
    const yearValue = document.getElementById("filter-year").value;

    let docs = getVisibleDocuments().filter(doc => {
        const matchName = doc.name.toLowerCase().includes(searchValue);
        const matchCategory = !categoryValue || doc.category === categoryValue;
        const matchUnit = !unitValue || doc.unit === unitValue;
        const matchYear = !yearValue ||
            new Date(doc.date).getFullYear().toString() === yearValue;

        return matchName && matchCategory && matchUnit && matchYear;
    }).sort((a, b) => new Date(b.date) - new Date(a.date));

    if (!docs.length) {
        list.innerHTML =
            '<tr><td colspan="6" class="empty">Không tìm thấy tài liệu phù hợp.</td></tr>';
    } else {
        list.innerHTML = docs.map((doc, index) => {
            const canDelete = currentUser.role === "admin" ||
                (isManager() && doc.uploadedBy === currentUser.username);

            return `
                <tr>
                    <td>${index + 1}</td>
                    <td>${escapeHTML(doc.name)}</td>
                    <td>${escapeHTML(doc.category)}</td>
                    <td>${escapeHTML(doc.unit)}</td>
                    <td>${formatDate(doc.date)}</td>
                    <td>
                        <button class="btn-small"
                            data-action="download"
                            data-id="${escapeHTML(doc.id)}">
                            Tải xuống
                        </button>
                        ${canDelete ? `
                            <button class="btn-small btn-delete"
                                data-action="delete-document"
                                data-id="${escapeHTML(doc.id)}">
                                Xóa
                            </button>
                        ` : ""}
                    </td>
                </tr>
            `;
        }).join("");
    }

    document.getElementById("document-count").textContent =
        "Tìm thấy " + docs.length + " tài liệu.";
}

document.getElementById("search-document").addEventListener("input", renderDocuments);
document.getElementById("filter-category").addEventListener("change", renderDocuments);
document.getElementById("filter-year").addEventListener("change", renderDocuments);

const unitFilter = document.getElementById("filter-unit");
if (unitFilter) {
    unitFilter.addEventListener("change", renderDocuments);
}

/* TỰ ĐỘNG CẬP NHẬT DANH SÁCH ĐƠN VỊ */
function updateUnitFilter() {
    const select = document.getElementById("filter-unit");
    if (!select) return;

    const oldValue = select.value;

    // Lấy đơn vị từ toàn bộ tài khoản đã tạo.
    const accountUnits = getUsers()
        .map(user => (user.unit || "").trim())
        .filter(Boolean);

    // Lấy thêm đơn vị từ tài liệu người dùng được quyền xem.
    const documentUnits = getVisibleDocuments()
        .map(doc => (doc.unit || "").trim())
        .filter(Boolean);

    // Gộp danh sách và loại bỏ tên trùng nhau.
    const units = [...new Set([...accountUnits, ...documentUnits])]
        .sort((a, b) => a.localeCompare(b, "vi"));

    select.innerHTML = '<option value="">Tất cả đơn vị</option>';

    units.forEach(unit => {
        const option = document.createElement("option");
        option.value = unit;
        option.textContent = unit;
        select.appendChild(option);
    });

    if (units.includes(oldValue)) {
        select.value = oldValue;
    }
}

/* LỌC THEO NĂM */
function updateYearFilter() {
    const select = document.getElementById("filter-year");
    if (!select) return;

    const oldValue = select.value;

    const years = [...new Set(
        getVisibleDocuments().map(doc =>
            new Date(doc.date).getFullYear().toString()
        )
    )].sort().reverse();

    select.innerHTML = '<option value="">Tất cả năm</option>';

    years.forEach(year => {
        const option = document.createElement("option");
        option.value = year;
        option.textContent = year;
        select.appendChild(option);
    });

    if (years.includes(oldValue)) select.value = oldValue;
}

/* 13. TÀI LIỆU CỦA BÍ THƯ */
function renderMySubmissions() {
    const list = document.getElementById("my-submission-list");

    if (!list || !currentUser || currentUser.role !== "secretary") return;

    const mine = getDocuments()
        .filter(doc =>
            doc.uploadedBy === currentUser.username &&
            doc.unit === currentUser.unit
        )
        .sort((a, b) => new Date(b.date) - new Date(a.date));

    if (!mine.length) {
        list.innerHTML =
            '<tr><td colspan="6" class="empty">Đơn vị chưa gửi tài liệu nào.</td></tr>';
        return;
    }

    list.innerHTML = mine.map((doc, index) => `
        <tr>
            <td>${index + 1}</td>
            <td>${escapeHTML(doc.name)}</td>
            <td>${escapeHTML(doc.category)}</td>
            <td>${formatDate(doc.date)}</td>
            <td>${getStatusLabel(doc.status)}</td>
            <td>${escapeHTML(doc.reviewNote ||
                (doc.status === "pending" ? "Đang chờ kiểm duyệt" : "—"))}</td>
        </tr>
    `).join("");
}

/* 14. DUYỆT VÀ PHÂN PHỐI TÀI LIỆU */
function renderPendingDocuments() {
    const list = document.getElementById("pending-document-list");

    if (!list || !isManager()) return;

    const pending = getDocuments().filter(doc => doc.status === "pending");

    if (pending.length === 0) {
        list.innerHTML = `
            <tr>
                <td colspan="8" class="empty">
                    Hiện không có tài liệu chờ duyệt.
                </td>
            </tr>
        `;
        return;
    }

    list.innerHTML = pending.map((doc, index) => `
        <tr>
            <td>${index + 1}</td>
            <td>${escapeHTML(doc.name)}</td>
            <td>${escapeHTML(doc.category)}</td>
            <td>${escapeHTML(doc.unit)}</td>
            <td>${escapeHTML(doc.uploadedBy)}</td>
            <td>
                <button class="btn-small"
                    data-action="download-pending"
                    data-id="${escapeHTML(doc.id)}">
                    Xem tài liệu
                </button>
            </td>
            <td>
                <div class="review-controls">
                    <label>Phân phối tài liệu:</label>

                    <select
                        data-review-target="${escapeHTML(doc.id)}"
                        onchange="toggleReviewUnits('${escapeHTML(doc.id)}')">
                        <option value="sender">Chỉ Chi đoàn gửi</option>
                        <option value="all">Tất cả Chi đoàn</option>
                        <option value="selected">Một số Chi đoàn</option>
                    </select>

                    <select multiple size="4"
                        data-review-units="${escapeHTML(doc.id)}"
                        class="review-unit-list"
                        style="display:none">
                        ${getUnitOptionsHTML()}
                    </select>

                    <small>Giữ phím Ctrl để chọn nhiều Chi đoàn.</small>
                </div>
            </td>
            <td>
                <button class="btn-small"
                    data-action="approve-document"
                    data-id="${escapeHTML(doc.id)}">
                    Duyệt
                </button>

                <button class="btn-small btn-delete"
                    data-action="reject-document"
                    data-id="${escapeHTML(doc.id)}">
                    Từ chối
                </button>
            </td>
        </tr>
    `).join("");
}

/* DANH SÁCH CHI ĐOÀN DÙNG KHI PHÂN PHỐI */
function getUnitOptionsHTML() {
    const units = [
        ...new Set(
            getUsers()
                .filter(user => ["secretary", "unit"].includes(user.role))
                .map(user => user.unit)
                .filter(Boolean)
        )
    ].sort((a, b) => a.localeCompare(b, "vi"));

    return units.map(unit => `
        <option value="${escapeHTML(unit)}">
            ${escapeHTML(unit)}
        </option>
    `).join("");
}

/* HIỆN HOẶC ẨN DANH SÁCH CHI ĐOÀN NHẬN */
function toggleReviewUnits(id) {
    const mode = document.querySelector(
        `[data-review-target="${CSS.escape(id)}"]`
    );

    const units = document.querySelector(
        `[data-review-units="${CSS.escape(id)}"]`
    );

    if (!mode || !units) return;

    units.style.display = mode.value === "selected" ? "block" : "none";
}

/* DUYỆT TÀI LIỆU VÀ CHỌN NƠI PHÂN PHỐI */
function approveDocument(id) {
    if (!isManager()) {
        alert("Bạn không có quyền duyệt tài liệu!");
        return;
    }

    const documents = getDocuments();

    const doc = documents.find(item =>
        item.id === id && item.status === "pending"
    );

    if (!doc) {
        alert("Tài liệu không còn ở trạng thái chờ duyệt!");
        return;
    }

    const mode = document.querySelector(
        `[data-review-target="${CSS.escape(id)}"]`
    );

    const unitSelect = document.querySelector(
        `[data-review-units="${CSS.escape(id)}"]`
    );

    const distribution = mode ? mode.value : "sender";
    let targetUnits = [];

    if (distribution === "selected") {
        targetUnits = unitSelect
            ? Array.from(unitSelect.selectedOptions).map(option => option.value)
            : [];

        if (targetUnits.length === 0) {
            alert("Vui lòng chọn ít nhất một Chi đoàn nhận tài liệu!");
            return;
        }
    }

    doc.status = "approved";
    doc.target = distribution;
    doc.targetUnits = targetUnits;
    doc.reviewedBy = currentUser.username;
    doc.reviewedAt = new Date().toISOString();

    if (distribution === "sender") {
        doc.reviewNote =
            "Đã duyệt. Tài liệu chỉ được phân phối cho Chi đoàn gửi.";
    } else if (distribution === "all") {
        doc.reviewNote =
            "Đã duyệt. Tài liệu được phân phối cho tất cả Chi đoàn.";
    } else {
        doc.reviewNote =
            "Đã duyệt. Tài liệu được phân phối cho: " +
            targetUnits.join(", ");
    }

    saveDocuments(documents);

    alert("Đã duyệt và phân phối tài liệu thành công!");

    renderPendingDocuments();
    renderDocuments();
    updateYearFilter();
    updateUnitFilter();
    updateDashboard();
    renderMySubmissions();
}

/* TỪ CHỐI TÀI LIỆU */
function rejectDocument(id) {
    if (!isManager()) {
        alert("Bạn không có quyền từ chối tài liệu!");
        return;
    }

    const documents = getDocuments();

    const doc = documents.find(item =>
        item.id === id && item.status === "pending"
    );

    if (!doc) return;

    const reason = prompt(
        "Nhập lý do từ chối để Bí thư Chi đoàn biết:"
    );

    if (reason === null) return;

    if (!reason.trim()) {
        alert("Vui lòng nhập lý do từ chối!");
        return;
    }

    doc.status = "rejected";
    doc.reviewedBy = currentUser.username;
    doc.reviewedAt = new Date().toISOString();
    doc.reviewNote = reason.trim();

    saveDocuments(documents);

    alert("Đã từ chối tài liệu!");

    renderPendingDocuments();
    renderMySubmissions();
}

/* 15. TẢI XUỐNG VÀ XÓA TÀI LIỆU */
function downloadDocument(id, allowPending = false) {
    let doc;

    if (allowPending && isManager()) {
        doc = getDocuments().find(item =>
            item.id === id && item.status === "pending"
        );
    } else {
        doc = getVisibleDocuments().find(item => item.id === id);
    }

    if (!doc) {
        alert("Bạn không có quyền truy cập tài liệu này!");
        return;
    }

    const link = document.createElement("a");
    link.href = doc.fileData;
    link.download = doc.fileName;

    document.body.appendChild(link);
    link.click();
    link.remove();
}

function deleteDocument(id) {
    const docs = getDocuments();
    const doc = docs.find(item => item.id === id);

    if (!doc) return;

    const canDelete = currentUser.role === "admin" ||
        (isManager() && doc.uploadedBy === currentUser.username);

    if (!canDelete) {
        alert("Bạn không có quyền xóa tài liệu này!");
        return;
    }

    if (!confirm('Bạn có chắc chắn muốn xóa tài liệu "' + doc.name + '"?')) {
        return;
    }

    saveDocuments(docs.filter(item => item.id !== id));

    alert("Đã xóa tài liệu!");

    renderDocuments();
    updateDashboard();
    updateYearFilter();
    updateUnitFilter();
}

/* 16. QUẢN LÝ TÀI KHOẢN */
document.getElementById("user-form").addEventListener("submit", function(event) {
    event.preventDefault();

    if (!isManager()) {
        alert("Bạn không có quyền tạo tài khoản!");
        return;
    }

    const fullname = document.getElementById("new-fullname").value.trim();
    const username = document.getElementById("new-username").value.trim();
    const password = document.getElementById("new-password").value;
    const role = document.getElementById("new-role").value;
    const unit = document.getElementById("new-unit").value.trim();

    if (!fullname || !username || !password || !role || !unit) {
        alert("Vui lòng nhập đầy đủ thông tin!");
        return;
    }

    if (password.length < 6) {
        alert("Mật khẩu phải có ít nhất 6 ký tự!");
        return;
    }

    if (role === "admin" && currentUser.role !== "admin") {
        alert("Chỉ Admin mới được tạo tài khoản Admin!");
        return;
    }

    const users = getUsers();

    if (users.some(user =>
        user.username.toLowerCase() === username.toLowerCase()
    )) {
        alert("Tên đăng nhập đã tồn tại!");
        return;
    }

    users.push({
        fullname,
        username,
        password,
        role,
        unit,
        createdBy: currentUser.username
    });

    saveUsers(users);

    alert("Tạo tài khoản thành công!");

    document.getElementById("user-form").reset();

    renderUsers();
    updateDashboard();
    updateUnitFilter();
});

function renderUsers() {
    const list = document.getElementById("user-list");

    if (!list || !isManager()) {
        if (list) list.innerHTML = "";
        return;
    }

    const users = getUsers();

    list.innerHTML = users.map((user, index) => {
        let actions = "";

        if (user.username !== currentUser.username &&
            !(user.role === "admin" && currentUser.role !== "admin")) {
            actions = `
                <button class="btn-small btn-delete"
                    data-action="delete-user"
                    data-username="${escapeHTML(user.username)}">
                    Xóa
                </button>
            `;
        }

        return `
            <tr>
                <td>${index + 1}</td>
                <td>${escapeHTML(user.fullname)}</td>
                <td>${escapeHTML(user.username)}</td>
                <td>${escapeHTML(getRoleName(user.role))}</td>
                <td>${escapeHTML(user.unit || "")}</td>
                <td>${actions}</td>
            </tr>
        `;
    }).join("");
}

function deleteUser(username) {
    if (!isManager()) {
        alert("Bạn không có quyền xóa tài khoản!");
        return;
    }

    if (username === currentUser.username) {
        alert("Không thể xóa tài khoản đang đăng nhập!");
        return;
    }

    const target = getUsers().find(user => user.username === username);
    if (!target) return;

    if (target.role === "admin" && currentUser.role !== "admin") {
        alert("Cán bộ Đoàn phường không được xóa tài khoản Admin!");
        return;
    }

    if (!confirm('Bạn có chắc chắn muốn xóa tài khoản "' + username + '"?')) {
        return;
    }

    saveUsers(getUsers().filter(user => user.username !== username));

    alert("Đã xóa tài khoản!");

    renderUsers();
    updateDashboard();
    updateUnitFilter();
}

/* 17. XỬ LÝ NÚT */
document.addEventListener("click", function(event) {
    const button = event.target.closest("[data-action]");
    if (!button) return;

    const action = button.dataset.action;
    const id = button.dataset.id;

    if (action === "download") downloadDocument(id);
    if (action === "download-pending") downloadDocument(id, true);
    if (action === "delete-document") deleteDocument(id);
    if (action === "approve-document") approveDocument(id);
    if (action === "reject-document") rejectDocument(id);
    if (action === "delete-user") deleteUser(button.dataset.username);
});

/* 18. KHÔI PHỤC ĐĂNG NHẬP */
function restoreSession() {
    const saved = localStorage.getItem(STORAGE_SESSION);

    if (!saved) {
        document.getElementById("login-screen").style.display = "flex";
        document.getElementById("app-screen").style.display = "none";
        return;
    }

    try {
        const session = JSON.parse(saved);
        const user = getUsers().find(item =>
            item.username === session.username
        );

        if (!user) throw new Error("Session không hợp lệ");

        currentUser = user;
        showApplication();

    } catch (error) {
        localStorage.removeItem(STORAGE_SESSION);

        document.getElementById("login-screen").style.display = "flex";
        document.getElementById("app-screen").style.display = "none";
    }
}

/* 19. KHỞI CHẠY */
initializeData();
restoreSession();

/* 20. BẤM DANH MỤC ĐỂ MỞ KHO TÀI LIỆU ĐÃ LỌC */
document.querySelectorAll(".category-card[data-category]").forEach(card => {
    card.addEventListener("click", function() {
        const category = this.dataset.category;

        document.getElementById("filter-category").value = category;
        document.getElementById("search-document").value = "";
        document.getElementById("filter-year").value = "";

        const unitFilter = document.getElementById("filter-unit");
        if (unitFilter) unitFilter.value = "";

        openPage("documents");
        renderDocuments();
    });
});
