"""
Model architectures for MedScan-AI:
- AlShehri5BlockCNN: exact PyTorch implementation of AlShehri et al. (2026) lightweight 5-block CNN
- DenseNet121Classifier: transfer-learning backbone for Chest X-Ray & Brain MRI
- ResNetClassifier: ResNet-18 (Modality Detector) and ResNet-50 (CT / Screening)
"""
from __future__ import annotations

from typing import Tuple

import torch
import torch.nn as nn
import torchvision.models as tv_models


def _conv_bn_relu(in_ch: int, out_ch: int) -> nn.Sequential:
    return nn.Sequential(
        nn.Conv2d(in_ch, out_ch, kernel_size=3, padding=1, bias=False),
        nn.BatchNorm2d(out_ch),
        nn.ReLU(inplace=True),
    )


class AlShehri5BlockCNN(nn.Module):
    """
    Lightweight 5-block CNN for 125x125x1 Brain MRI classification (AlShehri et al., 2026).
    - Block 1: 2x Conv(64) + BN + ReLU -> MaxPool(2) -> Dropout(0.25)
    - Block 2: 2x Conv(128) + BN + ReLU -> MaxPool(2) -> Dropout(0.25)
    - Block 3..5: 3x Conv(256) + BN + ReLU -> MaxPool(2) -> Dropout(0.30)
    - GlobalAveragePooling -> FC(256) + ReLU + Drop(0.40) -> FC(64) + ReLU + Drop(0.30) -> FC(num_classes)
    """

    def __init__(self, num_classes: int = 4) -> None:
        super().__init__()
        self.block1 = nn.Sequential(
            _conv_bn_relu(1, 64),
            _conv_bn_relu(64, 64),
            nn.MaxPool2d(2),
            nn.Dropout(0.25),
        )
        self.block2 = nn.Sequential(
            _conv_bn_relu(64, 128),
            _conv_bn_relu(128, 128),
            nn.MaxPool2d(2),
            nn.Dropout(0.25),
        )
        self.block3 = nn.Sequential(
            _conv_bn_relu(128, 256),
            _conv_bn_relu(256, 256),
            _conv_bn_relu(256, 256),
            nn.MaxPool2d(2),
            nn.Dropout(0.30),
        )
        self.block4 = nn.Sequential(
            _conv_bn_relu(256, 256),
            _conv_bn_relu(256, 256),
            _conv_bn_relu(256, 256),
            nn.MaxPool2d(2),
            nn.Dropout(0.30),
        )
        self.block5 = nn.Sequential(
            _conv_bn_relu(256, 256),
            _conv_bn_relu(256, 256),
            _conv_bn_relu(256, 256),
            nn.MaxPool2d(2),
            nn.Dropout(0.30),
        )
        self.gap = nn.AdaptiveAvgPool2d((1, 1))
        self.classifier = nn.Sequential(
            nn.Flatten(),
            nn.Linear(256, 256),
            nn.ReLU(inplace=True),
            nn.Dropout(0.40),
            nn.Linear(256, 64),
            nn.ReLU(inplace=True),
            nn.Dropout(0.30),
            nn.Linear(64, num_classes),
        )

    @property
    def gradcam_target_layer(self) -> nn.Module:
        # Final conv+bn+relu block before maxpool in block5
        return self.block5[2]

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        x = self.block1(x)
        x = self.block2(x)
        x = self.block3(x)
        x = self.block4(x)
        x = self.block5(x)
        x = self.gap(x)
        return self.classifier(x)


def build_densenet121(num_classes: int, pretrained: bool = True) -> Tuple[nn.Module, nn.Module]:
    weights = tv_models.DenseNet121_Weights.DEFAULT if pretrained else None
    model = tv_models.densenet121(weights=weights)
    in_features = model.classifier.in_features
    model.classifier = nn.Sequential(
        nn.Dropout(0.25),
        nn.Linear(in_features, num_classes),
    )
    target_layer = model.features.denseblock4.denselayer16.conv2
    return model, target_layer


def build_resnet18(num_classes: int, pretrained: bool = True) -> Tuple[nn.Module, nn.Module]:
    weights = tv_models.ResNet18_Weights.DEFAULT if pretrained else None
    model = tv_models.resnet18(weights=weights)
    in_features = model.fc.in_features
    model.fc = nn.Linear(in_features, num_classes)
    target_layer = model.layer4[-1].conv2
    return model, target_layer


def build_resnet50(num_classes: int, pretrained: bool = True) -> Tuple[nn.Module, nn.Module]:
    weights = tv_models.ResNet50_Weights.DEFAULT if pretrained else None
    model = tv_models.resnet50(weights=weights)
    in_features = model.fc.in_features
    model.fc = nn.Linear(in_features, num_classes)
    target_layer = model.layer4[-1].conv3
    return model, target_layer
