CREATE TABLE IF NOT EXISTS "__EFMigrationsHistory" (
    "MigrationId" TEXT NOT NULL CONSTRAINT "PK___EFMigrationsHistory" PRIMARY KEY,
    "ProductVersion" TEXT NOT NULL
);

BEGIN TRANSACTION;
CREATE TABLE "Expenses" (
    "Id" INTEGER NOT NULL CONSTRAINT "PK_Expenses" GENERATED ALWAYS AS IDENTITY PRIMARY KEY
);

INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
VALUES ('20261112231346_InitialCreate', '10.0.14');

COMMIT;

BEGIN TRANSACTION;
DROP TABLE "Expenses";

CREATE TABLE "TransactionCategories" (
    "Id" INTEGER NOT NULL CONSTRAINT "PK_TransactionCategories" GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "Category" TEXT NULL
);

CREATE TABLE "Transactions" (
    "Id" INTEGER NOT NULL CONSTRAINT "PK_Transactions" GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "Time" TEXT NULL,
    "Type" TEXT NULL,
    "CategoryId" INTEGER NULL,
    "Description" TEXT NULL,
    "Amount" REAL NULL,
    CONSTRAINT "FK_Transactions_TransactionCategories_CategoryId" FOREIGN KEY ("CategoryId") REFERENCES "TransactionCategories" ("Id")
);

CREATE INDEX "IX_Transactions_CategoryId" ON "Transactions" ("CategoryId");

INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
VALUES ('20261113201801_TransactionCategories', '10.0.14');

COMMIT;

BEGIN TRANSACTION;
INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
VALUES ('20261113203726_Transactions', '10.0.14');

COMMIT;

BEGIN TRANSACTION;
CREATE TABLE "ef_temp_Transactions" (
    "Id" INTEGER NOT NULL CONSTRAINT "PK_Transactions" GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "Amount" REAL NULL,
    "CategoryId" INTEGER NULL,
    "Description" TEXT NULL,
    "Time" TEXT NULL,
    "Type" TEXT NULL,
    CONSTRAINT "FK_Transactions_TransactionCategories_CategoryId" FOREIGN KEY ("CategoryId") REFERENCES "TransactionCategories" ("Id")
);

INSERT INTO "ef_temp_Transactions" ("Id", "Amount", "CategoryId", "Description", "Time", "Type")
OVERRIDING SYSTEM VALUE
SELECT "Id", "Amount", "CategoryId", "Description", "Time", "Type"
FROM "Transactions";

COMMIT;

BEGIN TRANSACTION;
DROP TABLE "Transactions";

ALTER TABLE "ef_temp_Transactions" RENAME TO "Transactions";

COMMIT;

BEGIN TRANSACTION;
CREATE INDEX "IX_Transactions_CategoryId" ON "Transactions" ("CategoryId");

COMMIT;

INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
VALUES ('20261123161246_ChangeTransactionAmountToDecimal', '10.0.14');

BEGIN TRANSACTION;
ALTER TABLE "Transactions" ADD "UserId" TEXT NULL;

CREATE TABLE "AspNetRoles" (
    "Id" TEXT NOT NULL CONSTRAINT "PK_AspNetRoles" PRIMARY KEY,
    "Name" TEXT NULL,
    "NormalizedName" TEXT NULL,
    "ConcurrencyStamp" TEXT NULL
);

CREATE TABLE "AspNetUsers" (
    "Id" TEXT NOT NULL CONSTRAINT "PK_AspNetUsers" PRIMARY KEY,
    "RecoveryEmail" TEXT NULL,
    "UserName" TEXT NULL,
    "NormalizedUserName" TEXT NULL,
    "Email" TEXT NULL,
    "NormalizedEmail" TEXT NULL,
    "EmailConfirmed" BOOLEAN NOT NULL,
    "PasswordHash" TEXT NULL,
    "SecurityStamp" TEXT NULL,
    "ConcurrencyStamp" TEXT NULL,
    "PhoneNumber" TEXT NULL,
    "PhoneNumberConfirmed" BOOLEAN NOT NULL,
    "TwoFactorEnabled" BOOLEAN NOT NULL,
    "LockoutEnd" TEXT NULL,
    "LockoutEnabled" BOOLEAN NOT NULL,
    "AccessFailedCount" INTEGER NOT NULL
);

CREATE TABLE "AspNetRoleClaims" (
    "Id" INTEGER NOT NULL CONSTRAINT "PK_AspNetRoleClaims" GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "RoleId" TEXT NOT NULL,
    "ClaimType" TEXT NULL,
    "ClaimValue" TEXT NULL,
    CONSTRAINT "FK_AspNetRoleClaims_AspNetRoles_RoleId" FOREIGN KEY ("RoleId") REFERENCES "AspNetRoles" ("Id") ON DELETE CASCADE
);

CREATE TABLE "AspNetUserClaims" (
    "Id" INTEGER NOT NULL CONSTRAINT "PK_AspNetUserClaims" GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "UserId" TEXT NOT NULL,
    "ClaimType" TEXT NULL,
    "ClaimValue" TEXT NULL,
    CONSTRAINT "FK_AspNetUserClaims_AspNetUsers_UserId" FOREIGN KEY ("UserId") REFERENCES "AspNetUsers" ("Id") ON DELETE CASCADE
);

CREATE TABLE "AspNetUserLogins" (
    "LoginProvider" TEXT NOT NULL,
    "ProviderKey" TEXT NOT NULL,
    "ProviderDisplayName" TEXT NULL,
    "UserId" TEXT NOT NULL,
    CONSTRAINT "PK_AspNetUserLogins" PRIMARY KEY ("LoginProvider", "ProviderKey"),
    CONSTRAINT "FK_AspNetUserLogins_AspNetUsers_UserId" FOREIGN KEY ("UserId") REFERENCES "AspNetUsers" ("Id") ON DELETE CASCADE
);

CREATE TABLE "AspNetUserRoles" (
    "UserId" TEXT NOT NULL,
    "RoleId" TEXT NOT NULL,
    CONSTRAINT "PK_AspNetUserRoles" PRIMARY KEY ("UserId", "RoleId"),
    CONSTRAINT "FK_AspNetUserRoles_AspNetRoles_RoleId" FOREIGN KEY ("RoleId") REFERENCES "AspNetRoles" ("Id") ON DELETE CASCADE,
    CONSTRAINT "FK_AspNetUserRoles_AspNetUsers_UserId" FOREIGN KEY ("UserId") REFERENCES "AspNetUsers" ("Id") ON DELETE CASCADE
);

CREATE TABLE "AspNetUserTokens" (
    "UserId" TEXT NOT NULL,
    "LoginProvider" TEXT NOT NULL,
    "Name" TEXT NOT NULL,
    "Value" TEXT NULL,
    CONSTRAINT "PK_AspNetUserTokens" PRIMARY KEY ("UserId", "LoginProvider", "Name"),
    CONSTRAINT "FK_AspNetUserTokens_AspNetUsers_UserId" FOREIGN KEY ("UserId") REFERENCES "AspNetUsers" ("Id") ON DELETE CASCADE
);

CREATE INDEX "IX_Transactions_UserId" ON "Transactions" ("UserId");

CREATE INDEX "IX_AspNetRoleClaims_RoleId" ON "AspNetRoleClaims" ("RoleId");

CREATE UNIQUE INDEX "RoleNameIndex" ON "AspNetRoles" ("NormalizedName");

CREATE INDEX "IX_AspNetUserClaims_UserId" ON "AspNetUserClaims" ("UserId");

CREATE INDEX "IX_AspNetUserLogins_UserId" ON "AspNetUserLogins" ("UserId");

CREATE INDEX "IX_AspNetUserRoles_RoleId" ON "AspNetUserRoles" ("RoleId");

CREATE INDEX "EmailIndex" ON "AspNetUsers" ("NormalizedEmail");

CREATE UNIQUE INDEX "UserNameIndex" ON "AspNetUsers" ("NormalizedUserName");

CREATE TABLE "ef_temp_Transactions" (
    "Id" INTEGER NOT NULL CONSTRAINT "PK_Transactions" GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "Amount" REAL NULL,
    "CategoryId" INTEGER NULL,
    "Description" TEXT NULL,
    "Time" TEXT NULL,
    "Type" TEXT NULL,
    "UserId" TEXT NULL,
    CONSTRAINT "FK_Transactions_AspNetUsers_UserId" FOREIGN KEY ("UserId") REFERENCES "AspNetUsers" ("Id"),
    CONSTRAINT "FK_Transactions_TransactionCategories_CategoryId" FOREIGN KEY ("CategoryId") REFERENCES "TransactionCategories" ("Id")
);

INSERT INTO "ef_temp_Transactions" ("Id", "Amount", "CategoryId", "Description", "Time", "Type", "UserId")
OVERRIDING SYSTEM VALUE
SELECT "Id", "Amount", "CategoryId", "Description", "Time", "Type", "UserId"
FROM "Transactions";

COMMIT;

BEGIN TRANSACTION;
DROP TABLE "Transactions";

ALTER TABLE "ef_temp_Transactions" RENAME TO "Transactions";

COMMIT;

BEGIN TRANSACTION;
CREATE INDEX "IX_Transactions_CategoryId" ON "Transactions" ("CategoryId");

CREATE INDEX "IX_Transactions_UserId" ON "Transactions" ("UserId");

COMMIT;

INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
VALUES ('20261123225454_AddIdentityAndUserOwnership', '10.0.14');

BEGIN TRANSACTION;
ALTER TABLE "AspNetUsers" ADD "FullName" TEXT NULL;

INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
VALUES ('20261123234010_AddFullNameToApplicationUser', '10.0.14');

COMMIT;

BEGIN TRANSACTION;
ALTER TABLE "AspNetUsers" ADD "ProfilePhoto" TEXT NULL;

INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
VALUES ('20261124005427_AddProfilePhotoToApplicationUser', '10.0.14');

COMMIT;

BEGIN TRANSACTION;
CREATE TABLE "Products" (
    "Id" TEXT NOT NULL CONSTRAINT "PK_Products" PRIMARY KEY,
    "Name" TEXT NOT NULL,
    "SellingPrice" TEXT NOT NULL,
    "CostPrice" TEXT NOT NULL,
    "UserId" TEXT NOT NULL,
    CONSTRAINT "FK_Products_AspNetUsers_UserId" FOREIGN KEY ("UserId") REFERENCES "AspNetUsers" ("Id") ON DELETE CASCADE
);

CREATE INDEX "IX_Products_UserId" ON "Products" ("UserId");

INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
VALUES ('20261124034311_AddSavedProducts', '10.0.14');

COMMIT;

BEGIN TRANSACTION;
INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
VALUES ('20261208050251_PostgreSQL', '10.0.14');

COMMIT;

