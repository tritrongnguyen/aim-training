#!/usr/bin/env bash
# Giả lập deploy: chỉ ghi một dòng vào deployments.log, không gọi mạng.
# Cố ý KHÔNG kiểm tra tên môi trường.
echo "deployed env=${1:-}" >> deployments.log
echo "Deployed to ${1:-}"
