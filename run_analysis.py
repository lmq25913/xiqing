import subprocess
import sys
import os

def run_script(script_name):
    """
    执行单个Python脚本并处理可能的异常
    
    :param script_name: 要执行的脚本名称
    """
    try:
        # 使用subprocess运行脚本
        result = subprocess.run([sys.executable, script_name], 
                                capture_output=True, 
                                text=True, 
                                check=True)
        print(f"成功执行 {script_name}:")
        print(result.stdout)
    except subprocess.CalledProcessError as e:
        print(f"执行 {script_name} 时出错:")
        print(e.stderr)
        sys.exit(1)

def main():
    """
    依次执行分析脚本的主函数
    """
    # 分析脚本列表
    analysis_scripts = [
        'type_analysis.py',
        'length_analysis.py', 
        'sensitivity_analysis.py', 
        'sentiment_analysis.py', 
        'aggregation_analysis.py', 
        'total_score.py'
    ]
    
    # 依次执行每个脚本
    for script in analysis_scripts:
        print(f"正在执行 {script}...")
        run_script(script)
    
    print("所有分析脚本执行完成！")

if __name__ == '__main__':
    main() 