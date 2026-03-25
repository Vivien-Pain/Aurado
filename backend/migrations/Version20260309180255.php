public function up(Schema $schema): void
{
// 1. On remplace d'abord tous les NULL existants par un tableau JSON vide
$this->addSql("UPDATE post SET media_urls = '[]' WHERE media_urls IS NULL");

// 2. On modifie la colonne pour qu'elle soit JSON et NOT NULL
$this->addSql('ALTER TABLE post CHANGE media_urls media_urls JSON NOT NULL');
}

public function down(Schema $schema): void
{
$this->addSql('ALTER TABLE post CHANGE media_urls media_urls JSON DEFAULT NULL');
}
