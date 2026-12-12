IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = N'InternProjectDB')
BEGIN
    CREATE DATABASE InternProjectDB;
END
GO

USE InternProjectDB;
GO

CREATE TABLE Users (
    id INT PRIMARY KEY IDENTITY(1,1),
    username NVARCHAR(50) NOT NULL UNIQUE,
    password_hash NVARCHAR(255) NOT NULL,
    full_name NVARCHAR(100) NOT NULL,
    is_active BIT NOT NULL DEFAULT 1,
    created_at DATETIME2 NOT NULL DEFAULT GETDATE()
);

CREATE TABLE Roles (
    id INT PRIMARY KEY IDENTITY(1,1),
    name NVARCHAR(50) NOT NULL UNIQUE,
    description NVARCHAR(255) NULL
);

CREATE TABLE Permissions (
    id INT PRIMARY KEY IDENTITY(1,1),
    code NVARCHAR(50) NOT NULL UNIQUE,
    description NVARCHAR(255) NULL
);

CREATE TABLE User_Roles (
    user_id INT NOT NULL,
    role_id INT NOT NULL,
    PRIMARY KEY (user_id, role_id),
    CONSTRAINT FK_UserRoles_User FOREIGN KEY (user_id) REFERENCES Users(id) ON DELETE CASCADE,
    CONSTRAINT FK_UserRoles_Role FOREIGN KEY (role_id) REFERENCES Roles(id) ON DELETE CASCADE
);

CREATE TABLE Role_Permissions (
    role_id INT NOT NULL,
    permission_id INT NOT NULL,
    PRIMARY KEY (role_id, permission_id),
    CONSTRAINT FK_RolePermissions_Role FOREIGN KEY (role_id) REFERENCES Roles(id) ON DELETE CASCADE,
    CONSTRAINT FK_RolePermissions_Perm FOREIGN KEY (permission_id) REFERENCES Permissions(id) ON DELETE CASCADE
);
GO

INSERT INTO Roles (name, description) VALUES
('Admin', N'مدیر کل سیستم'),
('IT_Expert', N'کارشناس فناوری اطلاعات'),
('Receptionist', N'مسئول پذیرش');

INSERT INTO Permissions (code, description) VALUES
('MANAGE_USERS', N'مدیریت کاربران و نقش‌ها'),
('VIEW_REPORTS', N'مشاهده گزارش‌های آماری'),
('CREATE_RECORD', N'ثبت اطلاعات جدید');

INSERT INTO Users (username, password_hash, full_name, is_active) VALUES
('hesam', '123456', N'حسام جان‌محمدی', 1),
('aghaei', '123456', N'مهندس آقایی', 1),
('guest_user', '123456', N'کاربر غیرفعال تستی', 0);

INSERT INTO User_Roles (user_id, role_id) VALUES
(1, 2),
(2, 1),
(3, 3);

INSERT INTO Role_Permissions (role_id, permission_id) VALUES
(1, 1), (1, 2), (1, 3),
(2, 2), (2, 3),
(3, 3);
GO