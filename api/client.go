package api

import (
	"os/exec"
	"strings"
)

func Explain(query, subtitleContext string) (string, error) {
	prompt := "Ответь по-русски одним предложением до 20 слов. Сразу передай мысль автора по запросу. Используй только субтитры. Если ответа нет, напиши «Недостаточно контекста»." + " " + query + " " + subtitleContext

	cmd := exec.Command("ollama", "run", "--keepalive", "15m",
    "qwen3:4b-instruct", prompt)
	output, err := cmd.Output()

	if err != nil {
		return "", err
	}

	return strings.TrimSpace(string(output)), nil
}