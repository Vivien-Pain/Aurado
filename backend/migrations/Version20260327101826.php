<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20260327101826 extends AbstractMigration
{
    public function getDescription(): string
    {
        return '';
    }

    public function up(Schema $schema): void
    {
        // this up() migration is auto-generated, please modify it to your needs
        $this->addSql('ALTER TABLE post DROP FOREIGN KEY `FK_5A8A6C8DCD09ADDB`');
        $this->addSql('DROP INDEX IDX_5A8A6C8DCD09ADDB ON post');
        $this->addSql('ALTER TABLE post DROP is_pinned, DROP retweet_count, DROP original_post_id, CHANGE media_urls media_urls JSON DEFAULT NULL');
        $this->addSql('ALTER TABLE user DROP is_read_only');
    }

    public function down(Schema $schema): void
    {
        // this down() migration is auto-generated, please modify it to your needs
        $this->addSql('ALTER TABLE post ADD is_pinned TINYINT DEFAULT 0 NOT NULL, ADD retweet_count INT DEFAULT 0 NOT NULL, ADD original_post_id INT DEFAULT NULL, CHANGE media_urls media_urls JSON NOT NULL');
        $this->addSql('ALTER TABLE post ADD CONSTRAINT `FK_5A8A6C8DCD09ADDB` FOREIGN KEY (original_post_id) REFERENCES post (id) ON UPDATE NO ACTION ON DELETE SET NULL');
        $this->addSql('CREATE INDEX IDX_5A8A6C8DCD09ADDB ON post (original_post_id)');
        $this->addSql('ALTER TABLE user ADD is_read_only TINYINT DEFAULT 0 NOT NULL');
    }
}
