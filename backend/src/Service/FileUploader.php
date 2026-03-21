<?php

namespace App\Service;

use Symfony\Component\HttpFoundation\File\UploadedFile;
use Symfony\Component\DependencyInjection\ParameterBag\ParameterBagInterface;

class FileUploader
{
    public function __construct(private ParameterBagInterface $parameterBag) {}

    public function uploadFile(UploadedFile $file, string $targetDirectory): string
    {
        $filename = uniqid() . '.' . $file->guessExtension();
        $uploadPath = $this->parameterBag->get('kernel.project_dir') . '/public/uploads/' . $targetDirectory;

        if (!is_dir($uploadPath)) {
            mkdir($uploadPath, 0777, true);
        }

        $file->move($uploadPath, $filename);

        return '/uploads/' . $targetDirectory . '/' . $filename;
    }
}
