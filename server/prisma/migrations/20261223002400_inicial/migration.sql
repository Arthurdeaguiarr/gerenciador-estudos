-- CreateTable
CREATE TABLE `usuario` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nome` VARCHAR(100) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `senha_hash` VARCHAR(255) NOT NULL,
    `criado_em` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `usuario_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `perfil_estudo` (
    `usuario_id` INTEGER NOT NULL,
    `objetivo` TEXT NOT NULL,
    `percentual_pratica` TINYINT UNSIGNED NOT NULL,
    `prazo_data` DATE NULL,
    `prazo_descricao` VARCHAR(150) NULL,
    `configurado_em` DATETIME(3) NULL,

    PRIMARY KEY (`usuario_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `materia` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `usuario_id` INTEGER NOT NULL,
    `nome` VARCHAR(100) NOT NULL,
    `arquivada_em` DATETIME(3) NULL,

    UNIQUE INDEX `materia_usuario_id_nome_key`(`usuario_id`, `nome`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `atividade` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `materia_id` INTEGER NOT NULL,
    `nome` VARCHAR(150) NOT NULL,
    `tipo` ENUM('TEORIA', 'PRATICA') NOT NULL,

    UNIQUE INDEX `atividade_materia_id_nome_key`(`materia_id`, `nome`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `disponibilidade` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `usuario_id` INTEGER NOT NULL,
    `dia_semana` TINYINT UNSIGNED NOT NULL,
    `inicio_minuto` SMALLINT UNSIGNED NOT NULL,
    `fim_minuto` SMALLINT UNSIGNED NOT NULL,

    INDEX `disponibilidade_usuario_id_dia_semana_idx`(`usuario_id`, `dia_semana`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `indisponibilidade` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `usuario_id` INTEGER NOT NULL,
    `data` DATE NOT NULL,
    `inicio_minuto` SMALLINT UNSIGNED NOT NULL,
    `fim_minuto` SMALLINT UNSIGNED NOT NULL,

    INDEX `indisponibilidade_usuario_id_data_idx`(`usuario_id`, `data`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `meta_semanal` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `materia_id` INTEGER NOT NULL,
    `semana_inicio` DATE NOT NULL,
    `minutos_teoria` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    `minutos_pratica` SMALLINT UNSIGNED NOT NULL DEFAULT 0,

    UNIQUE INDEX `meta_semanal_materia_id_semana_inicio_key`(`materia_id`, `semana_inicio`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `bloco_planejado` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `meta_id` INTEGER NOT NULL,
    `data` DATE NOT NULL,
    `inicio_minuto` SMALLINT UNSIGNED NOT NULL,
    `fim_minuto` SMALLINT UNSIGNED NOT NULL,
    `tipo` ENUM('TEORIA', 'PRATICA') NOT NULL,

    INDEX `bloco_planejado_meta_id_data_idx`(`meta_id`, `data`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sessao_estudo` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `atividade_id` INTEGER NOT NULL,
    `inicio` DATETIME(3) NOT NULL,
    `fim` DATETIME(3) NULL,

    INDEX `sessao_estudo_atividade_id_inicio_idx`(`atividade_id`, `inicio`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `proposta` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `usuario_id` INTEGER NOT NULL,
    `tipo` ENUM('PLANO_INICIAL', 'ALTERACAO', 'IMPREVISTO', 'PROXIMA_SEMANA') NOT NULL,
    `semana_inicio` DATE NOT NULL,
    `conteudo` JSON NOT NULL,
    `status` ENUM('PENDENTE', 'CONFIRMADA', 'RECUSADA') NOT NULL DEFAULT 'PENDENTE',
    `criada_em` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `respondida_em` DATETIME(3) NULL,

    INDEX `proposta_usuario_id_status_idx`(`usuario_id`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `perfil_estudo` ADD CONSTRAINT `perfil_estudo_usuario_id_fkey` FOREIGN KEY (`usuario_id`) REFERENCES `usuario`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `materia` ADD CONSTRAINT `materia_usuario_id_fkey` FOREIGN KEY (`usuario_id`) REFERENCES `usuario`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `atividade` ADD CONSTRAINT `atividade_materia_id_fkey` FOREIGN KEY (`materia_id`) REFERENCES `materia`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `disponibilidade` ADD CONSTRAINT `disponibilidade_usuario_id_fkey` FOREIGN KEY (`usuario_id`) REFERENCES `usuario`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `indisponibilidade` ADD CONSTRAINT `indisponibilidade_usuario_id_fkey` FOREIGN KEY (`usuario_id`) REFERENCES `usuario`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `meta_semanal` ADD CONSTRAINT `meta_semanal_materia_id_fkey` FOREIGN KEY (`materia_id`) REFERENCES `materia`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `bloco_planejado` ADD CONSTRAINT `bloco_planejado_meta_id_fkey` FOREIGN KEY (`meta_id`) REFERENCES `meta_semanal`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sessao_estudo` ADD CONSTRAINT `sessao_estudo_atividade_id_fkey` FOREIGN KEY (`atividade_id`) REFERENCES `atividade`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `proposta` ADD CONSTRAINT `proposta_usuario_id_fkey` FOREIGN KEY (`usuario_id`) REFERENCES `usuario`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
