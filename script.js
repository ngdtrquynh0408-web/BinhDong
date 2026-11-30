
/* =====================================
   BÌNH ĐÔNG YOUTH PORTAL
   Quản lý tài liệu bằng LocalStorage
===================================== */

const STORAGE_USERS = "bdyp_users";
const STORAGE_DOCS = "bdyp_documents";
const STORAGE_SESSION = "bdyp_session";

let currentUser = null;

/* =====================================
   1. KHỞI TẠO DỮ LIỆU
===================================== */

function initializeData() {
    if (!localStorage.getItem(STORAGE_USERS)) {
        const defaultUsers = [
            {
                fullname: "Quản trị viên",
                username: "admin",
                password: "admin123",
                role: "admin",
                unit: "BCH Đoàn phường Bình Đông"
            },
            {
                fullname: "Cán bộ Đoàn",
                username: "canbo",
                password: "canbo123",
                role: "staff",
                unit: "BCH Đoàn phường Bình Đông"
            },
            {
                fullname: "Chi đoàn Khu phố 15",
                username: "kp15",
                password: "kp15123",
                role: "unit",
                unit: "Khu phố 15"
            }
        ];

        localStorage.setItem(
            STORAGE_USERS,
            JSON.stringify(defaultUsers)
        );
    }

    if (!localStorage.getItem(STORAGE_DOCS)) {
        localStorage.setItem(STORAGE_DOCS, JSON.stringify([]));
    }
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

/* =====================================
   2. HÀM HỖ TRỢ
===================================== */

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, function (char) {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[char];
    });
}

function formatDate(date) {
    return new Date(date).toLocaleDateString("vi-VN");
}

function getRoleName(role) {
    if (role === "admin") return "Quản trị viên";
    if (role === "staff") return "Cán bộ Đoàn phường";
    if (role === "unit") return "Tài khoản Chi đoàn";

    return "Người dùng";
}

/* =====================================
   3. ĐĂNG NHẬP
===================================== */

document.getElementById("login-form").addEventListener("submit", function (event) {
    event.preventDefault();

    const username = document.getElementById("login-username").value.trim();
    const password = document.getElementById("login-password").value;

    const users = getUsers();

    const user = users.find(function (item) {
        return item.username === username &&
               item.password === password;
    });

    if (!user) {
        document.getElementById("login-error").textContent =
            "Tên đăng nhập hoặc mật khẩu không chính xác!";

        return;
    }

    currentUser = user;

    localStorage.setItem(
        STORAGE_SESSION,
        JSON.stringify(user)
    );

    document.getElementById("login-error").textContent = "";

    showApplication();
});

/* =====================================
   4. HIỂN THỊ HỆ THỐNG
===================================== */

function showApplication() {
    document.getElementById("login-screen").style.display = "none";
    document.getElementById("app-screen").style.display = "flex";

    document.getElementById("user-name").textContent =
        currentUser.fullname;

    document.getElementById("user-role").textContent =
        getRoleName(currentUser.role);

    document.getElementById("user-avatar").textContent =
        currentUser.fullname.charAt(0).toUpperCase();

    updateMenu();
    updateDashboard();
updateYearFilter();
    renderDocuments();
    renderUsers();
}

/* =====================================
   5. PHÂN QUYỀN MENU
===================================== */

function updateMenu() {
    const menuItems = document.querySelectorAll(".menu-item");

    menuItems.forEach(function (item) {
        const allowedRoles = item.dataset.role;

        if (!allowedRoles) {
            item.style.display = "block";
            return;
        }

        const roles = allowedRoles.split(",");

        if (roles.includes(currentUser.role)) {
            item.style.display = "block";
        } else {
            item.style.display = "none";
        }
    });
}

/* =====================================
   6. CHUYỂN TRANG
===================================== */

const pageTitles = {
    dashboard: "Tổng quan",
    documents: "Kho tài liệu",
    upload: "Tải lên tài liệu",
    categories: "Danh mục tài liệu",
    users: "Quản lý tài khoản"
};

function openPage(pageName) {
    if (pageName === "upload" &&
        !["admin", "staff"].includes(currentUser.role)) {
        alert("Bạn không có quyền truy cập chức năng này!");
        return;
    }

    if (pageName === "users" && currentUser.role !== "admin") {
        alert("Chỉ quản trị viên mới được quản lý tài khoản!");
        return;
    }

    document.querySelectorAll(".page").forEach(function (page) {
        page.classList.remove("active");
    });

    document.querySelectorAll(".menu-item").forEach(function (item) {
        item.classList.remove("active");
    });

    const selectedPage = document.getElementById(pageName);

    if (!selectedPage) return;

    selectedPage.classList.add("active");

    const selectedMenu = document.querySelector(
        '.menu-item[data-page="' + pageName + '"]'
    );

    if (selectedMenu) {
        selectedMenu.classList.add("active");
    }

    document.getElementById("page-title").textContent =
        pageTitles[pageName] || "Bình Đông Youth Portal";

    if (pageName === "dashboard") {
        updateDashboard();
    }

    if (pageName === "documents") {
        renderDocuments();
    }

    if (pageName === "users") {
        renderUsers();
    }
}

document.querySelectorAll(".menu-item").forEach(function (item) {
    item.addEventListener("click", function (event) {
        event.preventDefault();

        openPage(item.dataset.page);
    });
});

/* =====================================
   7. ĐĂNG XUẤT
===================================== */

document.getElementById("logout-button").addEventListener("click", function () {
    const confirmLogout = confirm("Bạn có chắc chắn muốn đăng xuất?");

    if (!confirmLogout) return;

    localStorage.removeItem(STORAGE_SESSION);

    currentUser = null;

    document.getElementById("app-screen").style.display = "none";
    document.getElementById("login-screen").style.display = "flex";

    document.getElementById("login-form").reset();
});

/* =====================================
   8. LỌC TÀI LIỆU THEO QUYỀN
===================================== */

function getVisibleDocuments() {
    const documents = getDocuments();

    if (currentUser.role === "admin" ||
        currentUser.role === "staff") {
        return documents;
    }

    return documents.filter(function (doc) {
        return doc.target === "all" ||
               doc.target === currentUser.unit;
    });
}

/* =====================================
   9. CẬP NHẬT TỔNG QUAN
===================================== */

function updateDashboard() {
    const documents = getVisibleDocuments();
    const users = getUsers();

    document.getElementById("total-documents").textContent =
        documents.length;

    document.getElementById("total-users").textContent =
        users.length;

    const recentArea = document.getElementById("recent-documents");

    if (documents.length === 0) {
        recentArea.innerHTML =
            '<p class="empty">Chưa có tài liệu nào được đăng tải.</p>';

        return;
    }

    const recentDocuments = [...documents]
        .sort(function (a, b) {
            return new Date(b.date) - new Date(a.date);
        })
        .slice(0, 5);

    recentArea.innerHTML = recentDocuments.map(function (doc) {
        return `
            <div class="recent-item">
                <div>
                    <strong>${escapeHTML(doc.name)}</strong>
                    <small>
                        ${escapeHTML(doc.category)}
                        · ${escapeHTML(doc.unit)}
                        · ${formatDate(doc.date)}
                    </small>
                </div>
                <button class="btn-small"
                    data-action="download"
                    data-id="${escapeHTML(doc.id)}">
                    Tải xuống
                </button>
            </div>
        `;
    }).join("");
}

/* =====================================
   10. TẢI LÊN TÀI LIỆU
===================================== */

const distributionType = document.getElementById("distribution-type");
const targetUnitWrap = document.getElementById("target-unit-wrap");
const targetUnitInput = document.getElementById("document-target-unit");

distributionType.addEventListener("change", function () {
    if (distributionType.value === "unit") {
        targetUnitWrap.classList.remove("hidden");
        targetUnitInput.required = true;
    } else {
        targetUnitWrap.classList.add("hidden");
        targetUnitInput.required = false;
        targetUnitInput.value = "";
    }
});

document.getElementById("upload-form").addEventListener("submit", function (event) {
    event.preventDefault();

    if (!["admin", "staff"].includes(currentUser.role)) {
        alert("Bạn không có quyền tải lên tài liệu!");
        return;
    }

    const name = document.getElementById("document-name").value.trim();
    const category = document.getElementById("document-category").value;
    const unit = document.getElementById("document-unit").value.trim();
    const distribution = distributionType.value;
    const fileInput = document.getElementById("document-file");
    const file = fileInput.files[0];

    if (!file) {
        alert("Vui lòng chọn tệp tài liệu!");
        return;
    }

    if (file.size > 2 * 1024 * 1024) {
        alert("Tệp tài liệu không được vượt quá 2 MB!");
        return;
    }

    const allowedExtensions = [
        "pdf", "doc", "docx",
        "xls", "xlsx", "ppt", "pptx"
    ];

    const extension = file.name.split(".").pop().toLowerCase();

    if (!allowedExtensions.includes(extension)) {
        alert("Định dạng tệp không được hỗ trợ!");
        return;
    }

    let target = "all";

    if (distribution === "unit") {
        target = targetUnitInput.value.trim();

        if (!target) {
            alert("Vui lòng nhập tên đơn vị nhận tài liệu!");
            return;
        }
    }

    const reader = new FileReader();

    reader.onload = function () {
        const documents = getDocuments();

        const newDocument = {
            id: Date.now().toString(),
            name: name,
            category: category,
            unit: unit,
            target: target,
            fileName: file.name,
            fileData: reader.result,
            date: new Date().toISOString(),
            uploadedBy: currentUser.username
        };

        documents.push(newDocument);

        try {
            saveDocuments(documents);
        } catch (error) {
            alert("Không thể lưu tài liệu. Bộ nhớ trình duyệt có thể đã đầy!");
            return;
        }

        alert("Tải lên và phân phối tài liệu thành công!");

        document.getElementById("upload-form").reset();
        targetUnitWrap.classList.add("hidden");
        targetUnitInput.required = false;

        updateDashboard();
        renderDocuments();
        openPage("documents");
    };

    reader.onerror = function () {
        alert("Không thể đọc tệp tài liệu!");
    };

    reader.readAsDataURL(file);
});

/* =====================================
   11. HIỂN THỊ DANH SÁCH TÀI LIỆU
===================================== */

function renderDocuments() {
    const list = document.getElementById("document-list");

    if (!list) return;

    const searchValue = document
        .getElementById("search-document")
        .value.toLowerCase()
        .trim();

    const categoryValue =
        document.getElementById("filter-category").value;

    const yearValue =
        document.getElementById("filter-year").value;

    let documents = getVisibleDocuments();

    documents = documents.filter(function (doc) {
        const matchName =
            doc.name.toLowerCase().includes(searchValue);

        const matchCategory =
            !categoryValue || doc.category === categoryValue;

        const docYear = new Date(doc.date).getFullYear().toString();

        const matchYear =
            !yearValue || docYear === yearValue;

        return matchName && matchCategory && matchYear;
    });

    documents.sort(function (a, b) {
        return new Date(b.date) - new Date(a.date);
    });

    if (documents.length === 0) {
        list.innerHTML = `
            <tr>
                <td colspan="6" class="empty">
                    Không tìm thấy tài liệu phù hợp.
                </td>
            </tr>
        `;
    } else {
        list.innerHTML = documents.map(function (doc, index) {
            let deleteButton = "";

            if (currentUser.role === "admin" ||
                (currentUser.role === "staff" &&
                 doc.uploadedBy === currentUser.username)) {
                deleteButton = `
                    <button class="btn-small btn-delete"
                        data-action="delete-document"
                        data-id="${escapeHTML(doc.id)}">
                        Xóa
                    </button>
                `;
            }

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
                        ${deleteButton}
                    </td>
                </tr>
            `;
        }).join("");
    }

    document.getElementById("document-count").textContent =
        "Tìm thấy " + documents.length + " tài liệu.";
}

/* =====================================
   12. TÌM KIẾM VÀ LỌC
===================================== */

document.getElementById("search-document").addEventListener(
    "input",
    renderDocuments
);

document.getElementById("filter-category").addEventListener(
    "change",
    renderDocuments
);

document.getElementById("filter-year").addEventListener(
    "change",
    renderDocuments
);

function updateYearFilter() {
    const yearSelect = document.getElementById("filter-year");
    const currentValue = yearSelect.value;

    const documents = getVisibleDocuments();

    const years = [...new Set(
        documents.map(function (doc) {
            return new Date(doc.date).getFullYear().toString();
        })
    )].sort().reverse();

    yearSelect.innerHTML =
        '<option value="">Tất cả năm</option>';

    years.forEach(function (year) {
        const option = document.createElement("option");

        option.value = year;
        option.textContent = year;

        yearSelect.appendChild(option);
    });

    if (years.includes(currentValue)) {
        yearSelect.value = currentValue;
    }
}

/* =====================================
   13. TẢI XUỐNG TÀI LIỆU
===================================== */

function downloadDocument(id) {
    const doc = getVisibleDocuments().find(function (item) {
        return item.id === id;
    });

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

/* =====================================
   14. XÓA TÀI LIỆU
===================================== */

function deleteDocument(id) {
    const documents = getDocuments();

    const doc = documents.find(function (item) {
        return item.id === id;
    });

    if (!doc) return;

    const canDelete =
        currentUser.role === "admin" ||
        (currentUser.role === "staff" &&
         doc.uploadedBy === currentUser.username);

    if (!canDelete) {
        alert("Bạn không có quyền xóa tài liệu này!");
        return;
    }

    const confirmDelete = confirm(
        'Bạn có chắc chắn muốn xóa tài liệu "' + doc.name + '"?'
    );

    if (!confirmDelete) return;

    const newDocuments = documents.filter(function (item) {
        return item.id !== id;
    });

    saveDocuments(newDocuments);

    alert("Đã xóa tài liệu!");

    renderDocuments();
    updateDashboard();
}

/* =====================================
   15. TẠO TÀI KHOẢN
===================================== */

document.getElementById("user-form").addEventListener("submit", function (event) {
    event.preventDefault();

    if (currentUser.role !== "admin") {
        alert("Chỉ quản trị viên mới được tạo tài khoản!");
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

    const users = getUsers();

    const usernameExists = users.some(function (user) {
        return user.username.toLowerCase() === username.toLowerCase();
    });

    if (usernameExists) {
        alert("Tên đăng nhập đã tồn tại!");
        return;
    }

    const newUser = {
        fullname: fullname,
        username: username,
        password: password,
        role: role,
        unit: unit
    };

    users.push(newUser);

    saveUsers(users);

    alert("Tạo tài khoản thành công!");

    document.getElementById("user-form").reset();

    renderUsers();
    updateDashboard();
});

/* =====================================
   16. HIỂN THỊ TÀI KHOẢN
===================================== */

function renderUsers() {
    const list = document.getElementById("user-list");

    if (!list) return;

    if (currentUser.role !== "admin") {
        list.innerHTML = "";
        return;
    }

    const users = getUsers();

    list.innerHTML = users.map(function (user, index) {
        let deleteButton = "";

        if (user.username !== currentUser.username) {
            deleteButton = `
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
                <td>${deleteButton}</td>
            </tr>
        `;
    }).join("");
}

/* =====================================
   17. XÓA TÀI KHOẢN
===================================== */

function deleteUser(username) {
    if (currentUser.role !== "admin") {
        alert("Bạn không có quyền xóa tài khoản!");
        return;
    }

    if (username === currentUser.username) {
        alert("Không thể xóa tài khoản đang đăng nhập!");
        return;
    }

    const confirmDelete = confirm(
        'Bạn có chắc chắn muốn xóa tài khoản "' + username + '"?'
    );

    if (!confirmDelete) return;

    const users = getUsers().filter(function (user) {
        return user.username !== username;
    });

    saveUsers(users);

    alert("Đã xóa tài khoản!");

    renderUsers();
    updateDashboard();
}

/* =====================================
   18. XỬ LÝ CÁC NÚT TRONG BẢNG
===================================== */

document.addEventListener("click", function (event) {
    const button = event.target.closest("[data-action]");

    if (!button) return;

    const action = button.dataset.action;
    const id = button.dataset.id;

    if (action === "download") {
        downloadDocument(id);
    }

    if (action === "delete-document") {
        deleteDocument(id);
    }

    if (action === "delete-user") {
        deleteUser(button.dataset.username);
    }
});

/* =====================================
   19. KHÔI PHỤC ĐĂNG NHẬP
===================================== */

function restoreSession() {
    const savedSession = localStorage.getItem(STORAGE_SESSION);

    if (!savedSession) {
        document.getElementById("login-screen").style.display = "flex";
        document.getElementById("app-screen").style.display = "none";
        return;
    }

    try {
        const session = JSON.parse(savedSession);

        const user = getUsers().find(function (item) {
            return item.username === session.username;
        });

        if (!user) {
            localStorage.removeItem(STORAGE_SESSION);
            document.getElementById("login-screen").style.display = "flex";
            document.getElementById("app-screen").style.display = "none";
            return;
        }

        currentUser = user;
        showApplication();
    } catch (error) {
        localStorage.removeItem(STORAGE_SESSION);
        document.getElementById("login-screen").style.display = "flex";
        document.getElementById("app-screen").style.display = "none";
    }
}

/* =====================================
   20. CHẠY CHƯƠNG TRÌNH
===================================== */

initializeData();
restoreSession();
