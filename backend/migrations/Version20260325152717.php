<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20260325152717 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Ajout de is_pinned et correction des media_urls nulls';
    }

    public function up(Schema $schema): void
    {
        // 1. On remplace d'abord tous les NULL existants par un tableau JSON vide
        $this->addSql("UPDATE post SET media_urls = '[]' WHERE media_urls IS NULL");

        // 2. On ajoute la colonne is_pinned (avec DEFAULT 0) et on modifie media_urls
        $this->addSql('ALTER TABLE post ADD is_pinned TINYINT(1) DEFAULT 0 NOT NULL, CHANGE media_urls media_urls JSON NOT NULL');
    }

    public function down(Schema $schema): void
    {
        // this down() migration is auto-generated, please modify it to your needs
        $this->addSql('ALTER TABLE post DROP is_pinned, CHANGE media_urls media_urls JSON DEFAULT NULL');
    }
}
